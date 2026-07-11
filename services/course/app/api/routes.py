"""Course HTTP endpoints. Routes stay thin — they only translate to/from schemas."""

from fastapi import APIRouter, status

from app.api.deps import CourseServiceDep
from sfc_schemas.common import ErrorResponse
from sfc_schemas.course import CourseSchema

router = APIRouter(prefix="/courses", tags=["courses"])


@router.get("", response_model=list[CourseSchema])
async def list_courses(service: CourseServiceDep) -> list[CourseSchema]:
    """Return the whole commercial catalogue."""
    courses = await service.list_courses()
    return [CourseSchema.model_validate(course) for course in courses]


@router.get(
    "/{course_id}",
    response_model=CourseSchema,
    responses={status.HTTP_404_NOT_FOUND: {"model": ErrorResponse}},
)
async def get_course(course_id: str, service: CourseServiceDep) -> CourseSchema:
    """Return one course by id (404 if unknown)."""
    course = await service.get_course(course_id)
    return CourseSchema.model_validate(course)
