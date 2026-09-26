"""Content HTTP endpoints. Routes stay thin — they only translate to/from schemas.

Gated by a valid access token: course content is paid material. Per-course
entitlement checks (via the access service) come on top of auth later.
"""

from typing import Annotated
from uuid import UUID

from fastapi import APIRouter, File, Form, UploadFile, status

from app.api.deps import (
    AdminDep,
    AnnouncementServiceDep,
    ContentServiceDep,
    CourseAccessDep,
    CurrentUserIdDep,
    EditorDep,
)
from app.services.content import FileSlot, UploadedFile
from sfc_schemas.content import (
    AnnouncementIn,
    AnnouncementSchema,
    NumberDetail,
    NumberSkeleton,
    NumberSummary,
    TaskAnswerUpdate,
    TaskOut,
)

router = APIRouter(prefix="/content", tags=["content"])

# Все эндпоинты платные: доступ гейтится по активному гранту на курс `?course=...`
# (CourseAccessDep). CurrentUserIdDep оставляем как явную отметку «нужен вход».


@router.get("/numbers", response_model=list[NumberSummary])
async def list_numbers(
    user_id: CurrentUserIdDep, _access: CourseAccessDep, service: ContentServiceDep
) -> list[NumberSummary]:
    """List every номер that has tasks (ЕГЭ order)."""
    return await service.list_numbers()


@router.get("/skeleton", response_model=list[NumberSkeleton])
async def read_skeleton(
    user_id: CurrentUserIdDep, _access: CourseAccessDep, service: ContentServiceDep
) -> list[NumberSkeleton]:
    """Lightweight skeleton of every номер (faces → block ids) for progress stats."""
    return await service.skeleton()


@router.get("/numbers/{number}", response_model=NumberDetail)
async def get_number(
    number: str, user_id: CurrentUserIdDep, _access: CourseAccessDep, service: ContentServiceDep
) -> NumberDetail:
    """Return one номер with its tasks (signed image URLs)."""
    return await service.get_number(number)


# Правка задач из админки. Права те же, что и у объявлений: пишет редактор (админ
# или помощник). id задачи — это ключ объекта в бакете (со слэшами и кириллицей),
# поэтому он едет в теле или в форме, а не в пути.


@router.patch("/tasks/answer", response_model=TaskOut)
async def update_task_answer(
    update: TaskAnswerUpdate, editor: EditorDep, service: ContentServiceDep
) -> TaskOut:
    """Поправить ответ задачи. Пустая строка стирает ответ."""
    return await service.set_answer(update.task_id, update.answer)


@router.put("/tasks/file", response_model=TaskOut)
async def replace_task_file(
    editor: EditorDep,
    service: ContentServiceDep,
    task_id: Annotated[str, Form()],
    slot: Annotated[FileSlot, Form()],
    file: Annotated[UploadFile, File()],
) -> TaskOut:
    """Заменить приложенный файл с входными данными («А» или «Б»)."""
    upload = UploadedFile(
        filename=file.filename or "",
        content_type=file.content_type or "application/octet-stream",
        data=await file.read(),
    )
    return await service.replace_file(task_id, slot, upload)


# Объявления курса. Чтение — как и остальной контент, по активному доступу к курсу;
# запись — только редакторам (EditorDep: админ и помощники), гранта им не требуется.


@router.get("/announcements", response_model=list[AnnouncementSchema])
async def list_announcements(
    course: str,
    user_id: CurrentUserIdDep,
    _access: CourseAccessDep,
    service: AnnouncementServiceDep,
) -> list[AnnouncementSchema]:
    """Лента объявлений курса, новое сверху."""
    announcements = await service.list_for_course(course)
    return [AnnouncementSchema.model_validate(item) for item in announcements]


@router.post(
    "/announcements", response_model=AnnouncementSchema, status_code=status.HTTP_201_CREATED
)
async def create_announcement(
    course: str,
    draft: AnnouncementIn,
    editor: EditorDep,
    service: AnnouncementServiceDep,
) -> AnnouncementSchema:
    """Опубликовать объявление в курсе (редактор)."""
    announcement = await service.create(course, draft, editor.sub)
    return AnnouncementSchema.model_validate(announcement)


@router.patch("/announcements/{announcement_id}", response_model=AnnouncementSchema)
async def update_announcement(
    announcement_id: UUID,
    draft: AnnouncementIn,
    editor: EditorDep,
    service: AnnouncementServiceDep,
) -> AnnouncementSchema:
    """Переписать объявление (редактор). id сохраняется: по нему стоят отметки
    «прочитано» у учеников."""
    announcement = await service.update(announcement_id, draft)
    return AnnouncementSchema.model_validate(announcement)


@router.delete("/announcements/{announcement_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_announcement(
    announcement_id: UUID, admin: AdminDep, service: AnnouncementServiceDep
) -> None:
    """Удалить объявление. Только админ: помощник пишет и правит, но не убирает
    из ленты то, что ученики уже прочитали."""
    await service.delete(announcement_id)
