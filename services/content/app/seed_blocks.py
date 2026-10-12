"""Сид названий работ: переносит темы КР/ДЗ, которые раньше лежали в коде фронта
(`lib/plan-data.ts`, таблица THEMES), в таблицу content_blocks.

Там названия привязывались к ПОЗИЦИИ работы, и с реальными слагами это разъехалось:
у №24 блоки сортируются `slidingwindow, линпр, мду, регулярки1, регулярки2, сплиты`,
а темы были перечислены в другом порядке, у №25 блоков пять, а тем три. Поэтому в
сиде название висит на слаге работы (`app/data/blocks_seed.json`), а не на её номере
по порядку.

Названия публичные (их видит ученик на карточке работы), секретов нет — файл живёт
в git, как и сид вариантов. Сид идемпотентен и НЕ трогает непустую таблицу: то, что
редактор уже назвал из админки, он не перезапишет.

    python -m app.seed_blocks
"""

import asyncio
import json
from pathlib import Path

from app.db.session import get_sessionmaker
from app.models.block import ContentBlock
from app.repositories.block import ContentBlockRepository

SEED_FILE = Path(__file__).with_name("data") / "blocks_seed.json"


async def seed() -> tuple[int, str]:
    """Заливает названия, если таблица пуста. Возвращает (сколько, пояснение)."""
    sessionmaker = get_sessionmaker()
    async with sessionmaker() as session:
        repo = ContentBlockRepository(session)
        existing = await repo.count()
        if existing:
            return 0, f"content_blocks уже наполнена ({existing}), сид пропущен"
        rows = json.loads(SEED_FILE.read_text(encoding="utf-8"))
        for row in rows:
            await repo.add(
                ContentBlock(
                    number=row["number"],
                    gran_slug=row["gran_slug"],
                    title=row["title"],
                )
            )
        await session.commit()
        return len(rows), "названия работ залиты"


def main() -> None:
    count, note = asyncio.run(seed())
    print(f"{note}" if not count else f"{note}: {count}")


if __name__ == "__main__":
    main()
