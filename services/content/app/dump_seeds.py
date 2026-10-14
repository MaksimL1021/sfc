"""Выгрузить слепок контента в бакет. Запускает АВТОР на проде.

Боевая база — источник истины по контенту: задачи правятся выгрузкой и админкой,
названия работ и витрина вариантов тоже. Разработчику на машину это приезжает
слепком в бакете (`_seed/*`), который он забирает вместе с картинками
(`python -m app.sync_local`).

    docker compose -f docker-compose.prod.yml exec content python -m app.dump_seeds

Выгружаются ровно три таблицы: задачи, названия работ, витрина вариантов. Видео,
объявления и тем более пользователи с покупками сюда не едут: видео это десятки
гигабайт, остальное — не структура курса, а живые данные учеников.
"""

import asyncio

from app import seed_blocks, seed_content, seed_variants


async def dump_all() -> None:
    """Выгрузить все три сида подряд."""
    await seed_content.dump()
    await seed_blocks.dump()
    await seed_variants.dump()


def main() -> None:
    asyncio.run(dump_all())
    print("слепок контента в бакете обновлён")


if __name__ == "__main__":
    main()
