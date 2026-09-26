"""Сид витрины «Варианты»: переносит варианты, которые раньше лежали в коде
фронта (`lib/variants-2025-26.ts` и `lib/variants-data.ts`), в таблицу
content_variants.

Данные лежат рядом, в `app/data/variants_seed.json`: это публичные названия и
ссылки на источник (kompege), секретов в них нет, поэтому файл живёт в git, а не
в бакете, как сид задач. Сид идемпотентен и НЕ трогает непустую таблицу:
варианты, добавленные из админки, он не перезапишет.

    python -m app.seed_variants
"""

import asyncio
import json
from pathlib import Path

from app.db.session import get_sessionmaker
from app.models.variant import ContentVariant
from app.repositories.variant import VariantRepository

SEED_FILE = Path(__file__).with_name("data") / "variants_seed.json"


async def seed() -> tuple[int, str]:
    """Заливает варианты, если таблица пуста. Возвращает (сколько, пояснение)."""
    sessionmaker = get_sessionmaker()
    async with sessionmaker() as session:
        repo = VariantRepository(session)
        existing = await repo.count()
        if existing:
            return 0, f"content_variants уже наполнена ({existing}), сид пропущен"
        rows = json.loads(SEED_FILE.read_text(encoding="utf-8"))
        for row in rows:
            await repo.add(
                ContentVariant(
                    id=row["id"],
                    year=row["year"],
                    section=row["section"],
                    name=row["name"],
                    source_url=row["source_url"],
                    timecodes=row["timecodes"],
                    position=row["position"],
                )
            )
        await session.commit()
        return len(rows), "варианты залиты"


def main() -> None:
    count, note = asyncio.run(seed())
    print(f"{note}" if not count else f"{note}: {count}")


if __name__ == "__main__":
    main()
