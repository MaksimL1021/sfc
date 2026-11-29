"""Publish a complete verified bank snapshot and schedule subsequent syncs."""

import argparse
import asyncio
import hashlib
import json
import logging
import mimetypes
import os
import re
from collections import Counter
from datetime import UTC, datetime, timedelta
from pathlib import Path

import httpx
from sqlalchemy import text

from app.bank_source import PUBLIC, CatalogRejected, build, packed
from app.core.config import get_settings
from app.core.storage import object_exists, put_object_stream
from app.db.session import get_engine

LOG = logging.getLogger("bank-sync")
MEDIA = re.compile(r"/task-bank/media/([0-9a-f]{64}\.[a-z0-9]+)")
LOCK = 170027


def local_catalog(root):
    index = json.loads((root / "index.json").read_bytes())
    tasks = []
    for chunk in sorted({row[4] for row in index}):
        data = (root / "task-bank/catalog" / chunk).read_bytes()
        if hashlib.sha256(data).hexdigest()[:16] != chunk.split("-")[-1].split(".")[0]:
            raise ValueError(f"Catalog checksum mismatch: {chunk}")
        tasks.extend(json.loads(data).values())
    if sorted(t["sourceId"] for t in tasks) != sorted(row[0] for row in index):
        raise ValueError("Incomplete bootstrap index")
    return tasks, set()


def prepare(tasks, media):
    settings = get_settings()
    assets = {}
    uploaded = set()

    def store(match):
        name = match[1]
        if name not in assets:
            path = media / name
            with path.open("rb") as stream:
                digest = hashlib.file_digest(stream, "sha256").hexdigest()
                if stream.seek(0, 2) == 0:
                    raise ValueError(f"Empty attachment {name}")
                key = f"task-bank/media/{digest}{path.suffix}"
                if key not in uploaded and not object_exists(key, settings):
                    stream.seek(0)
                    put_object_stream(
                        key,
                        stream,
                        settings,
                        mimetypes.guess_type(name)[0] or "application/octet-stream",
                    )
                uploaded.add(key)
                assets[name] = key
        return assets[name]

    revisions = {}
    for t in tasks:

        def image(match, source_id=t["sourceId"]):
            ref = MEDIA.fullmatch(match[1])
            if not ref:
                raise ValueError(f"Unexpected image in task {source_id}")
            return 'src="' + store(ref) + '"'

        body = {
            "html": re.sub(r'src="([^"]*)"', image, t["html"]),
            "answer": t["answer"],
            "files": [],
        }
        if t.get("sourceLabel"):
            body["sourceLabel"] = t["sourceLabel"]
        for f in t["files"]:
            ref = MEDIA.fullmatch(f["url"])
            if not ref:
                raise ValueError(f"Unexpected attachment in task {t['sourceId']}")
            body["files"].append({"name": f["name"], "key": store(ref)})
        row = {k: t[k] for k in ("number", "difficulty", "created")}
        row.update(source_id=t["sourceId"], body=packed(body).decode())
        row["digest"] = hashlib.sha256(packed(row)).hexdigest()
        if row["source_id"] in revisions:
            raise ValueError("Duplicate source ID")
        revisions[row["source_id"]] = row
    return revisions


async def sync(conn, args):
    # content runs Alembic independently; the worker may start first on deployment.
    if args.every and not await conn.scalar(
        text("SELECT to_regclass('content_bank_state') IS NOT NULL")
    ):
        return 10
    state = (
        await conn.execute(
            text("""SELECT active, pending_missing,
        extract(epoch from (now()-last_success)) AS age FROM content_bank_state""")
        )
    ).one()
    if args.every and state.age is not None and state.age < args.every:
        return max(1, int(args.every - state.age))
    previous = dict(
        (
            await conn.execute(
                text("""SELECT i.source_id,r.number FROM content_bank_item i
        JOIN content_bank_revision r USING(digest) WHERE i.release_id=:v"""),
                {"v": state.active},
            )
        ).all()
    )
    await conn.commit()
    # Operators can stage the existing offline archive once in the worker volume.
    staged = PUBLIC / "bootstrap"
    bootstrap = args.bootstrap or (
        staged if state.active is None and (staged / "index.json").is_file() else None
    )
    if bootstrap:
        tasks, hidden = await asyncio.to_thread(local_catalog, bootstrap)
        media = bootstrap / "task-bank/media"
    else:
        tasks, hidden = await asyncio.to_thread(build, args.feed_dir)
        media = PUBLIC / "media"
    counts = Counter(t["number"] for t in tasks)
    expected = {str(i) for i in range(1, 28)} - {"19", "20", "21"} | {"19-21"}
    if set(counts) != expected or any(
        counts[n] < old * 0.8 for n, old in Counter(previous.values()).items()
    ):
        raise CatalogRejected(
            "Incomplete catalog or group shrank by more than 20%; retaining active release"
        )
    rows = await asyncio.to_thread(prepare, tasks, media)
    missing = previous.keys() - rows.keys() - hidden
    retain = missing - set(state.pending_missing)
    async with conn.begin():
        await conn.execute(
            text("""INSERT INTO content_bank_revision(digest,source_id,number,difficulty,created,body)
            VALUES (:digest,:source_id,:number,:difficulty,CAST(CAST(:created AS text) AS timestamptz),CAST(:body AS jsonb))
            ON CONFLICT (digest) DO NOTHING"""),
            list(rows.values()),
        )
        old = dict(
            (
                await conn.execute(
                    text("SELECT source_id,digest FROM content_bank_item WHERE release_id=:v"),
                    {"v": state.active},
                )
            ).all()
        )
        mapping = {key: row["digest"] for key, row in rows.items()}
        mapping.update({key: old[key] for key in retain})
        active = state.active
        if mapping != old:
            active = await conn.scalar(
                text("INSERT INTO content_bank_release DEFAULT VALUES RETURNING id")
            )
            await conn.execute(
                text("INSERT INTO content_bank_item VALUES (:v,:k,:d)"),
                [{"v": active, "k": k, "d": d} for k, d in mapping.items()],
            )
        await conn.execute(
            text(
                "UPDATE content_bank_state SET active=:v,last_success=now(),error=NULL,first_failure=NULL,notified_at=NULL,pending_missing=:ids"
            ),
            {"v": active, "ids": sorted(retain)},
        )
    LOG.info(
        "Release %s: %d tasks, %d added, %d changed, %d removed, %d pending confirmations",
        active,
        len(mapping),
        len(mapping.keys() - old.keys()),
        sum(mapping[k] != old[k] for k in mapping.keys() & old.keys()),
        len(old.keys() - mapping.keys()),
        len(retain),
    )
    return args.every


async def check_health():
    async with get_engine().connect() as conn:
        fresh = await conn.scalar(
            text("""SELECT active IS NOT NULL AND
            last_success > now() - interval '8 days' FROM content_bank_state""")
        )
    return bool(fresh)


async def report_failure(conn, exc):
    # One optional notification per failure streak. Persistent DB state survives restarts.
    result = await conn.execute(
        text("""UPDATE content_bank_state SET last_failure=now(),
        first_failure=COALESCE(first_failure,now()), error=:error
        RETURNING first_failure, notified_at"""),
        {"error": str(exc)[:1500]},
    )
    first_failure, notified = result.one()
    await conn.commit()
    url = os.getenv("BANK_ALERT_WEBHOOK")
    urgent = isinstance(exc, CatalogRejected)
    if (
        not url
        or notified
        or (not urgent and datetime.now(UTC) - first_failure < timedelta(days=1))
    ):
        return
    try:
        async with httpx.AsyncClient(timeout=10) as client:
            response = await client.post(
                url, json={"text": "SFC: банк задач не обновился. Проверьте task-bank-sync."}
            )
            response.raise_for_status()
    except httpx.HTTPError:
        LOG.warning("Bank sync notification could not be delivered")
        return
    await conn.execute(text("UPDATE content_bank_state SET notified_at=now()"))
    await conn.commit()


async def run(args):
    while True:
        try:
            async with get_engine().connect() as conn:
                locked = await conn.scalar(text("SELECT pg_try_advisory_lock(:k)"), {"k": LOCK})
                if not locked and not args.every:
                    raise RuntimeError("Another bank sync is running")
                try:
                    if args.rollback is not None:
                        result = await conn.execute(
                            text("""UPDATE content_bank_state
                            SET active=:v, pending_missing='{}', last_success=now(), error=NULL, first_failure=NULL, notified_at=NULL
                            WHERE EXISTS (SELECT 1 FROM content_bank_release WHERE id=:v)"""),
                            {"v": args.rollback},
                        )
                        if not result.rowcount:
                            raise ValueError("Unknown release")
                        await conn.commit()
                        LOG.info("Rolled back to release %s", args.rollback)
                        return
                    delay = await sync(conn, args) if locked else 60
                except Exception as exc:
                    await conn.rollback()
                    if locked:
                        await report_failure(conn, exc)
                    raise
                finally:
                    if locked:
                        await conn.rollback()
                        await conn.execute(text("SELECT pg_advisory_unlock(:k)"), {"k": LOCK})
        except Exception:
            if not args.every:
                raise
            LOG.exception("Bank update failed; retrying in 15 minutes")
            delay = 900
        if not args.every:
            return
        await asyncio.sleep(delay)


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    mode = parser.add_mutually_exclusive_group()
    mode.add_argument("--check", action="store_true")
    mode.add_argument("--rollback", type=int)
    mode.add_argument("--bootstrap", type=Path)
    mode.add_argument("--feed-dir", type=Path)
    parser.add_argument("--every", type=int, default=0)
    args = parser.parse_args()
    if args.every and (
        args.bootstrap or args.feed_dir or args.rollback is not None or args.every < 1
    ):
        parser.error("--every requires live feeds and a positive interval")
    logging.basicConfig(level=logging.INFO)
    if args.check:
        raise SystemExit(0 if asyncio.run(check_health()) else 1)
    asyncio.run(run(args))
