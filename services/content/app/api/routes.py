"""Content HTTP endpoints. Routes stay thin — they only translate to/from schemas.

Gated by a valid access token: course content is paid material. Per-course
entitlement checks (via the access service) come on top of auth later.
"""

from fastapi import APIRouter

from app.api.deps import ContentServiceDep, CourseAccessDep, CurrentUserIdDep
from sfc_schemas.content import NumberDetail, NumberSkeleton, NumberSummary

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
