"""Content service — the authority on a course's editorial material.

Reads the task catalogue and hands out short-lived signed URLs for the images in
object storage. Answers are never exposed here (input checking will be a separate
server-side endpoint once answers are finalised).
"""

from pathlib import Path

from app.core.config import Settings
from app.core.exceptions import NotFoundError
from app.core.storage import presigned_get_url
from app.models.task import ContentTask
from app.repositories.task import ContentTaskRepository
from sfc_schemas.content import (
    Face,
    FaceBlocks,
    NumberDetail,
    NumberSkeleton,
    NumberSummary,
    TaskOut,
)

# Порядок граней, в котором их показывают грид и «План».
FACE_ORDER: tuple[Face, ...] = (Face.kr, Face.dz, Face.repeat, Face.new)


def _number_sort_key(number: str) -> tuple[int, int]:
    """Numeric order for номера, with the combined «19-21» sitting after 19."""
    head, _, tail = number.partition("-")
    return (int(head), int(tail) if tail else 0)


class ContentService:
    """Business layer for reading course content."""

    def __init__(self, repo: ContentTaskRepository, settings: Settings) -> None:
        self._repo = repo
        self._settings = settings

    async def list_numbers(self) -> list[NumberSummary]:
        """Return every номер that has tasks, in ЕГЭ order."""
        counts = sorted(await self._repo.number_counts(), key=lambda c: _number_sort_key(c[0]))
        return [NumberSummary(id=number, task_count=count) for number, count in counts]

    async def skeleton(self) -> list[NumberSkeleton]:
        """Скелет всех номеров: грани → id блоков, без задач и картинок."""
        by_number: dict[str, dict[Face, list[str]]] = {}
        for number, face, gran in await self._repo.all_face_blocks():
            by_number.setdefault(number, {}).setdefault(Face(face), []).append(gran)
        skeletons: list[NumberSkeleton] = []
        for number in sorted(by_number, key=_number_sort_key):
            faces = [
                FaceBlocks(face=face, blocks=sorted(by_number[number][face]))
                for face in FACE_ORDER
                if face in by_number[number]
            ]
            skeletons.append(NumberSkeleton(id=number, faces=faces))
        return skeletons

    async def get_number(self, number: str) -> NumberDetail:
        """Return one номер with its tasks (signed image URLs). 404 if it has none."""
        tasks = await self._repo.list_for_number(number)
        if not tasks:
            raise NotFoundError(f"номер {number} не найден")
        return NumberDetail(id=number, tasks=[self._to_out(task) for task in tasks])

    def _file_url(self, task: ContentTask, key: str | None, suffix: str = "") -> str | None:
        """Подписанная ссылка на приложенный файл; расширение из самого ключа
        (не всегда .txt - бывают и .xlsx/.xls/.ods)."""
        if not key:
            return None
        return presigned_get_url(
            key,
            self._settings,
            download_name=f"{task.number}-{task.subnumber}{suffix}{Path(key).suffix}",
        )

    def _to_out(self, task: ContentTask) -> TaskOut:
        return TaskOut(
            id=task.id,
            number=task.number,
            subnumber=task.subnumber,
            gran_slug=task.gran_slug,
            face=Face(task.face) if task.face else None,
            # Картинку условия подписываем, ТОЛЬКО если её реально покажут: когда у
            # задачи есть body_text, фронт рисует текст (и figure_url, если он есть),
            # а сам скриншот не открывает никогда. Таких задач подавляющее
            # большинство, и подпись каждой ссылки - основная трата времени на этом
            # эндпоинте; заодно объект скриншота у транскрибированных задач уже
            # удалён из бакета (app.prune_base_images), то есть ссылка вела в никуда.
            image_url=(None if task.body_text else presigned_get_url(task.id, self._settings)),
            answer=task.answer,
            body_text=task.body_text,
            figure_url=(
                presigned_get_url(task.figure_key, self._settings) if task.figure_key else None
            ),
            file_url=self._file_url(task, task.file_key, suffix="-А" if task.file_key_b else ""),
            file_url_b=self._file_url(task, task.file_key_b, suffix="-Б"),
        )
