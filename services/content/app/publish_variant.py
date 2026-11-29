"""Publish a normalized exam from the local importer into SFC storage."""

import argparse
import asyncio
import hashlib
import json
import mimetypes
import re
from pathlib import Path
from urllib.parse import parse_qs, urlsplit

from sqlalchemy import text

from app.core.config import get_settings
from app.core.storage import object_exists, put_object_stream
from app.db.session import get_engine

MEDIA = re.compile(r"/(task-bank/media/([0-9a-f]{64})\.[a-z0-9]+)")
REFERENCE_SCALE = [
    0,
    7,
    14,
    20,
    27,
    34,
    40,
    43,
    46,
    48,
    51,
    54,
    56,
    59,
    62,
    64,
    67,
    70,
    72,
    75,
    78,
    80,
    83,
    85,
    88,
    90,
    93,
    95,
    98,
    100,
]


def digest(value):
    encoded = json.dumps(value, ensure_ascii=False, sort_keys=True, separators=(",", ":"))
    return hashlib.sha256(encoded.encode()).hexdigest()


def prepare(snapshot, media):
    kim, tasks, keys = snapshot["kim"], snapshot["tasks"], snapshot["keys"]
    if [t["number"] for t in tasks] != list(range(1, 28)) or len(keys) != 27:
        raise ValueError("Ожидались 27 номеров и 27 ключей")
    settings = get_settings()
    stored = set()

    def asset(url):
        match = MEDIA.fullmatch(url)
        if not match:
            raise ValueError(f"Недопустимая ссылка на файл: {url}")
        key, checksum = match.groups()
        if key not in stored:
            path = media / Path(key).name
            with path.open("rb") as stream:
                if (
                    not path.stat().st_size
                    or hashlib.file_digest(stream, "sha256").hexdigest() != checksum
                ):
                    raise ValueError(f"Повреждён файл {path.name}")
                if not object_exists(key, settings):
                    stream.seek(0)
                    put_object_stream(
                        key,
                        stream,
                        settings,
                        mimetypes.guess_type(key)[0] or "application/octet-stream",
                    )
            stored.add(key)
        return key

    revisions = []
    for task, answer in zip(tasks, keys, strict=True):
        if (
            not isinstance(answer, str)
            or not answer.strip()
            or not 1 <= task["rows"] <= 100
            or not 1 <= task["columns"] <= 32
        ):
            raise ValueError(f"Неполное задание № {task['number']}")
        rows, columns = task["rows"], task["columns"]
        if rows * columns > 1:
            lines = [line.split() for line in answer.splitlines()]
            if len(lines) > rows or any(len(line) != columns for line in lines):
                raise ValueError(f"Ключ № {task['number']} несовместим с таблицей ответа")
        if task["number"] in (26, 27):
            expected_shape = (1, 2) if task["number"] == 26 else (2, 2)
            if (rows, columns) != expected_shape or len(answer.splitlines()) != rows:
                raise ValueError(
                    f"Правила частичного балла не поддерживают формат № {task['number']}"
                )
        body = {k: task[k] for k in ("number", "sourceId", "rows", "columns")}
        body["html"] = re.sub(r'src="([^"]*)"', lambda m: f'src="{asset(m[1])}"', task["html"])
        body["files"] = [{"name": f["name"], "key": asset(f["url"])} for f in task["files"]]
        if task["number"] in (20, 21):
            common = revisions[18][1]
            body["context"] = {"html": common["html"], "files": common["files"]}
        revisions.append((digest([body, answer, "ege-27-v1"]), body, answer))
    grading = {"rules": "ege-27-v1", "secondary": REFERENCE_SCALE if kim == 25135392 else None}
    return revisions, grading


async def publish(variant_id, snapshot_path, media):
    async with get_engine().begin() as conn:
        url = await conn.scalar(
            text("SELECT source_url FROM content_variants WHERE id=:id FOR UPDATE"),
            {"id": variant_id},
        )
        snapshot = json.loads(snapshot_path.read_bytes())
        kim = snapshot["kim"]
        source = urlsplit(url or "")
        if source.hostname not in ("kompege.ru", "www.kompege.ru") or parse_qs(source.query).get(
            "kim"
        ) != [str(kim)]:
            raise ValueError("КИМ не совпадает со ссылкой карточки витрины")
        revisions, grading = await asyncio.to_thread(prepare, snapshot, media)
        params = {
            "kim": kim,
            "digest": digest([grading, [r[0] for r in revisions]]),
            "grading": json.dumps(grading),
        }
        release = await conn.scalar(
            text("""INSERT INTO content_variant_release(kim,digest,grading)
            VALUES (:kim,:digest,CAST(:grading AS jsonb)) ON CONFLICT (kim,digest) DO NOTHING
            RETURNING id"""),
            params,
        )
        if release is None:
            release = await conn.scalar(
                text("""SELECT id FROM content_variant_release
                WHERE kim=:kim AND digest=:digest"""),
                params,
            )
        else:
            for checksum, body, answer in revisions:
                args = {
                    "kim": kim,
                    "number": body["number"],
                    "digest": checksum,
                    "body": json.dumps(body),
                    "answer": answer,
                    "release": release,
                }
                await conn.execute(
                    text("""INSERT INTO content_variant_task_revision(kim,number,digest,body,answer)
                    VALUES (:kim,:number,:digest,CAST(:body AS jsonb),:answer)
                    ON CONFLICT (kim,number,digest) DO NOTHING"""),
                    args,
                )
                await conn.execute(
                    text("""INSERT INTO content_variant_release_item(release_id,number,task_id)
                    SELECT :release, number, id FROM content_variant_task_revision
                    WHERE kim=:kim AND number=:number AND digest=:digest"""),
                    args,
                )
        await conn.execute(
            text("""INSERT INTO content_variant_publication(variant_id,release_id)
            VALUES (:id,:release) ON CONFLICT (variant_id) DO UPDATE
            SET release_id=excluded.release_id, checked_at=now()"""),
            {"id": variant_id, "release": release},
        )
    return release


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("variant_id")
    parser.add_argument("snapshot", type=Path)
    parser.add_argument("--media", required=True, type=Path)
    args = parser.parse_args()
    print(asyncio.run(publish(args.variant_id, args.snapshot, args.media)))
