"""Video service — видео-разборы работ номера.

Разбор привязан к блоку грани: в блоке идут задачи одной работы, видео у них
общее. Сам файл не храним, в базе ссылка на внешний плеер и наши таймкоды.
"""

from collections.abc import Sequence

from app.core.exceptions import NotFoundError, ValidationError
from app.models.video import ContentVideo
from app.repositories.task import ContentTaskRepository
from app.repositories.video import VideoRepository
from sfc_schemas.content import VideoIn


class VideoService:
    """Business layer for work videos."""

    def __init__(self, repo: VideoRepository, tasks: ContentTaskRepository) -> None:
        self._repo = repo
        self._tasks = tasks

    async def list_for_number(self, number: str) -> Sequence[ContentVideo]:
        """Разборы всех работ номера."""
        return await self._repo.list_for_number(number)

    async def upsert(self, draft: VideoIn) -> ContentVideo:
        """Завести или переписать разбор работы.

        Блок проверяем по задачам: разбор без работы висел бы в базе мёртвым
        грузом и никогда не показался бы (страница строится по задачам).
        """
        blocks = await self._tasks.blocks_of(draft.number)
        if draft.gran_slug not in blocks:
            raise ValidationError(f"в номере {draft.number} нет работы «{draft.gran_slug}»")

        timecodes = [{"time": t.time, "label": t.label} for t in draft.timecodes] or None
        video = await self._repo.get(draft.number, draft.gran_slug)
        if video is None:
            return await self._repo.add(
                ContentVideo(
                    number=draft.number,
                    gran_slug=draft.gran_slug,
                    url=draft.url.strip(),
                    timecodes=timecodes,
                )
            )
        video.url = draft.url.strip()
        video.timecodes = timecodes
        return video

    async def delete(self, number: str, gran_slug: str) -> None:
        """Убрать разбор работы. 404, если его нет."""
        video = await self._repo.get(number, gran_slug)
        if video is None:
            raise NotFoundError(f"у работы «{gran_slug}» номера {number} нет разбора")
        await self._repo.delete(video)
