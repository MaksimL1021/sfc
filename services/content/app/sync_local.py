"""Привести локальный контент к боевому. Запускает РАЗРАБОТЧИК у себя.

Одна команда вместо четырёх: копирует объекты с боевого MinIO (картинки задач и
приложенные файлы), а затем заливает в локальную базу слепок контента из бакета
(задачи, названия работ, витрина вариантов).

    docker compose -f docker-compose.local.yml exec content python -m app.sync_local

Таблицы контента ЗАМЕНЯЮТСЯ целиком: смысл команды в том, чтобы экраны выглядели
как на проде, поэтому локальные правки контента (переименованная работа, свой
вариант) не переживут запуск. Пользователи, покупки и прогресс не трогаются
вовсе: это своя локальная песочница, и у разработчика она своя.

Видео-разборы не тянутся (десятки гигабайт на полный курс): работа и вариант без
файла покажут пунктирную рамку «разбора пока нет». Нужны — `--with-videos`.

Боевой базе эта команда ничего не делает: она только читает бакет. Слепок в
бакете обновляет автор на сервере (`python -m app.dump_seeds`).
"""

import argparse
import asyncio

from app import seed_blocks, seed_content, seed_variants
from app.pull_content import copy_content


async def reseed() -> None:
    """Перезалить все три таблицы контента из слепка в бакете."""
    tasks = await seed_content.seed(force=True)
    print(f"задач: {tasks}")
    count, note = await seed_blocks.seed(force=True)
    print(f"{note}: {count}" if count else note)
    count, note = await seed_variants.seed(force=True)
    print(f"{note}: {count}" if count else note)


def main() -> None:
    parser = argparse.ArgumentParser(description="Привести локальный контент к боевому")
    parser.add_argument(
        "--with-videos", action="store_true", help="тянуть и видео-разборы (десятки гигабайт)"
    )
    parser.add_argument(
        "--force-objects", action="store_true", help="перекачать объекты, а не только изменившиеся"
    )
    args = parser.parse_args()

    ok = copy_content(force=args.force_objects, with_videos=args.with_videos)
    if not ok:
        raise SystemExit("объекты доехали не все — сид не трогаем, запусти команду ещё раз")
    asyncio.run(reseed())
    print("локальный контент совпадает с боевым")


if __name__ == "__main__":
    main()
