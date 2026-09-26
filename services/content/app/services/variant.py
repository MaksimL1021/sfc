"""Variant service — витрина раздела «Варианты» и её правка из админки.

Сам вариант решается на источнике, у нас только витрина и таймкоды разбора.
`id` варианта не меняется никогда: по нему у учеников стоят отметки «решено».
"""

from collections.abc import Sequence

from app.core.exceptions import NotFoundError, ValidationError
from app.models.variant import ContentVariant
from app.repositories.variant import VariantRepository
from sfc_schemas.content import VariantIn, VariantUpdate


def _timecodes(draft: VariantIn | VariantUpdate) -> list[dict[str, str]] | None:
    """Пустой список таймкодов означает «разбора нет» — храним как NULL."""
    return [{"time": t.time, "label": t.label} for t in draft.timecodes] or None


class VariantService:
    """Business layer for the variants showcase."""

    def __init__(self, repo: VariantRepository) -> None:
        self._repo = repo

    async def list_all(self) -> Sequence[ContentVariant]:
        """Вся витрина: год → раздел → варианты."""
        return await self._repo.list_all()

    async def create(self, draft: VariantIn) -> ContentVariant:
        """Добавить вариант. Слаг должен быть свободен: он же ключ отметки
        «решено», и занять его дважды значит слить два варианта в один."""
        if await self._repo.get(draft.id) is not None:
            raise ValidationError(f"вариант с id «{draft.id}» уже есть")
        position = await self._repo.next_position(draft.year, draft.section)
        return await self._repo.add(
            ContentVariant(
                id=draft.id,
                year=draft.year.strip(),
                section=draft.section.strip(),
                name=draft.name.strip(),
                source_url=draft.source_url.strip(),
                timecodes=_timecodes(draft),
                position=position,
            )
        )

    async def update(self, variant_id: str, draft: VariantUpdate) -> ContentVariant:
        """Переписать вариант. 404, если его нет."""
        variant = await self._repo.get(variant_id)
        if variant is None:
            raise NotFoundError(f"вариант {variant_id} не найден")
        moved = variant.year != draft.year.strip() or variant.section != draft.section.strip()
        variant.year = draft.year.strip()
        variant.section = draft.section.strip()
        variant.name = draft.name.strip()
        variant.source_url = draft.source_url.strip()
        variant.timecodes = _timecodes(draft)
        if moved:
            # Переехал в другой раздел — встаёт в его конец, а не в старое место.
            variant.position = await self._repo.next_position(variant.year, variant.section)
        return variant

    async def delete(self, variant_id: str) -> None:
        """Убрать вариант из витрины. 404, если его нет."""
        if not await self._repo.delete(variant_id):
            raise NotFoundError(f"вариант {variant_id} не найден")
