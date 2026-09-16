"""Заливка приложенных файлов с входными данными (задачи №3/9/17/18/22/24/26/27
и т.п., которые нужно решать программой) в бакет + проставление content_tasks.file_key.

Читает `files/<номер>/<слаг-грани>/<подномер>.<расширение>` (.txt/.xlsx/.xls/.ods —
какое исходное), заливает каждый в бакет под ключом
`numbers/<номер>/<слаг-грани>/<подномер>.<расширение>` и проставляет file_key у
задачи с id `numbers/<номер>/<слаг-грани>/<подномер>.png` (id всегда .png — это
ключ картинки условия, а не приложения). Требует DATABASE_URL и S3_* в окружении.

    python -m app.import_files --files ../../tools/content_migration/files
"""

import argparse
import asyncio
import mimetypes
from pathlib import Path

from app.core.config import get_settings
from app.core.storage import put_object_bytes
from app.db.session import get_sessionmaker
from app.repositories.task import ContentTaskRepository


def read_files(root: Path) -> list[tuple[str, str, bytes]]:
    """Собирает (id задачи, ключ бакета, байты) из files/<номер>/<грань>/<подномер>.*."""
    items: list[tuple[str, str, bytes]] = []
    for path in sorted(root.rglob("*")):
        if not path.is_file():
            continue
        parts = path.relative_to(root).with_suffix("").parts
        if len(parts) != 3:
            continue
        number, gran_slug, subnumber = parts
        task_id = f"numbers/{number}/{gran_slug}/{subnumber}.png"
        bucket_key = f"numbers/{number}/{gran_slug}/{subnumber}{path.suffix}"
        data = path.read_bytes()
        if data:
            items.append((task_id, bucket_key, data))
    return items


async def store(items: list[tuple[str, str, bytes]]) -> tuple[int, int]:
    """Заливает файлы в бакет и проставляет file_key; возвращает (обновлено, не найдено)."""
    settings = get_settings()
    sessionmaker = get_sessionmaker()
    updated = missing = 0
    async with sessionmaker() as session:
        repo = ContentTaskRepository(session)
        for task_id, bucket_key, data in items:
            content_type = mimetypes.guess_type(bucket_key)[0] or "application/octet-stream"
            put_object_bytes(bucket_key, data, settings, content_type)
            if await repo.set_file_key(task_id, bucket_key):
                updated += 1
            else:
                missing += 1
        await session.commit()
    return updated, missing


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--files", required=True, type=Path, help="папка files/")
    args = parser.parse_args()
    items = read_files(args.files)
    updated, missing = asyncio.run(store(items))
    print(f"обновлено: {updated}, не найдено задач: {missing}")


if __name__ == "__main__":
    main()
