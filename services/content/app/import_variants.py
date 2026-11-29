"""Import eligible KompEGE archive entries registered in the local content catalog."""

import asyncio
import json
import mimetypes
import re
from collections import Counter
from hashlib import file_digest, sha256
from pathlib import Path
from tempfile import TemporaryDirectory

from sqlalchemy import text

from app.core.config import get_settings
from app.core.storage import object_exists, put_object_bytes, put_object_stream
from app.db.session import get_engine
from app.kege import fetch_archive
from app.publish_variant import publish
from app.variant_source import RemovedVariant, bank, fetch, normalize


def archive_material(kim, snapshot, media):
    """Keep a complete private copy when current grading rules cannot represent a KIM."""
    data = snapshot.read_bytes()
    settings = get_settings()
    for name in set(re.findall(rb"/task-bank/media/([0-9a-f]{64}\.[a-z0-9]+)", data)):
        path = media / name.decode()
        key = f"task-bank/media/{path.name}"
        with path.open("rb") as stream:
            if file_digest(stream, "sha256").hexdigest() != path.stem:
                raise ValueError(f"Повреждён файл {path.name}")
            if not object_exists(key, settings):
                stream.seek(0)
                put_object_stream(
                    key,
                    stream,
                    settings,
                    mimetypes.guess_type(key)[0] or "application/octet-stream",
                )
    key = f"variants/archive/{kim}/{sha256(data).hexdigest()}.json"
    put_object_bytes(key, data, settings, "application/json")
    return key


async def import_catalog():
    from app.sync_variants import sync

    archive = await asyncio.to_thread(fetch_archive)
    await sync(dry_run=False, archive=archive)
    items = [item for item in archive if item.start_year >= 2025]
    if not items:
        raise ValueError("Пустой список вариантов")
    async with get_engine().connect() as conn:
        catalog = dict(
            (await conn.execute(text("SELECT source_url,id FROM content_variants"))).all()
        )
    profile = Path("/var/lib/kompege-account")
    needs_login = not (profile / "Default").is_dir()
    report = {}
    media_failures = Counter()
    for item in items:
        try:
            if not item.kim:
                report[item.slug] = {"status": "external"}
                continue
            if item.source_url not in catalog:
                report[item.slug] = {"status": "removed"}
                continue
            kim = int(item.kim)
            source = await asyncio.to_thread(fetch, kim)
            if str(source.get("kim")) != item.kim:
                raise ValueError("Источник вернул другой КИМ")
            restrictions = [k for k in ("oneAttempt", "authRequired") if source.get(k)]
            if restrictions or source.get("hideAnswer"):
                async with get_engine().begin() as conn:
                    await conn.execute(
                        text("DELETE FROM content_variant_publication WHERE variant_id=:id"),
                        {"id": catalog[item.source_url]},
                    )
            if source.get("oneAttempt"):
                report[item.slug] = {"status": "restricted", "flags": restrictions}
                continue
            account_read = bool(source.get("authRequired"))
            if account_read:
                from app.variant_account import LoginRequired, read_conditions

                if not needs_login:
                    try:
                        source = await read_conditions(profile, kim)
                    except LoginRequired:
                        needs_login = True
                if needs_login:
                    report[item.slug] = {"status": "login_required"}
                    continue
            with TemporaryDirectory() as stage:
                root = Path(stage)
                bank.PUBLIC = root / "source"
                (bank.PUBLIC / "media").mkdir(parents=True)
                media = root / "media"
                media.mkdir()
                snapshot, failures = await asyncio.to_thread(
                    normalize, kim, source, root, account_conditions=account_read
                )
                media_failures.update(failures)
                missing = sum(failures.values())
                reason = None
                if account_read or source.get("hideAnswer"):
                    reason = "Открыты только условия"
                elif not missing:
                    try:
                        revision = await publish(catalog[item.source_url], snapshot, media)
                        report[item.slug] = {"status": "published", "revision": str(revision)}
                        continue
                    except ValueError as exc:
                        reason = str(exc)
                key = await asyncio.to_thread(archive_material, kim, snapshot, media)
                report[item.slug] = {
                    "status": "incomplete" if missing else "archived",
                    "key": key,
                    "missingFiles": missing,
                    "reason": reason,
                }
        except RemovedVariant:
            report[item.slug] = {"status": "unavailable"}
        except Exception as exc:
            # Avoid exposing source URLs or browser session details in worker logs.
            report[item.slug] = {"status": "error", "reason": type(exc).__name__}
        finally:
            print(item.slug, report.get(item.slug, {}).get("status"), flush=True)
    manifest = [
        {
            "id": item.slug,
            "kim": item.kim,
            "year": item.year,
            "title": item.name,
            "section": item.section,
            "source": item.source_url,
            **report[item.slug],
        }
        for item in items
    ]
    counts = dict(Counter(row["status"] for row in manifest))
    if counts.get("error") == len(items):
        raise RuntimeError("Не удалось обработать архив")
    put_object_bytes(
        "variants/archive/catalog.json", bank.packed(manifest), get_settings(), "application/json"
    )
    async with get_engine().begin() as conn:
        await conn.execute(
            text("""INSERT INTO content_variant_sync_summary(singleton,finished_at,counts)
            VALUES(true,now(),CAST(:counts AS jsonb)) ON CONFLICT(singleton) DO UPDATE
            SET finished_at=excluded.finished_at,counts=excluded.counts"""),
            {"counts": json.dumps(dict(counts, media_failures=dict(media_failures)))},
        )
    print("Archive complete", counts, flush=True)


if __name__ == "__main__":
    asyncio.run(import_catalog())
