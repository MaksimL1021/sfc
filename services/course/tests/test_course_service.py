"""Unit tests for the course service (no DB — a fake repository stands in)."""

from datetime import date

import pytest
from app.core.exceptions import CourseNotFoundError
from app.models.course import Course
from app.services.course import CourseService

from sfc_schemas.course import CourseStatus


class FakeCourseRepository:
    """In-memory stand-in for CourseRepository."""

    def __init__(self, courses: list[Course]) -> None:
        self._courses = courses

    async def list_all(self) -> list[Course]:
        return self._courses

    async def get_by_id(self, course_id: str) -> Course | None:
        return next((c for c in self._courses if c.id == course_id), None)


def _course(course_id: str) -> Course:
    return Course(
        id=course_id,
        title="Test",
        price_full=1000,
        price_installment=None,
        status=CourseStatus.OPEN,
        closes_at=date(2027, 6, 20),
    )


@pytest.fixture
def service() -> CourseService:
    repo = FakeCourseRepository([_course("a"), _course("b")])
    return CourseService(repo)  # type: ignore[arg-type]


async def test_list_courses_returns_all(service: CourseService) -> None:
    courses = await service.list_courses()
    assert {c.id for c in courses} == {"a", "b"}


async def test_get_course_found(service: CourseService) -> None:
    course = await service.get_course("a")
    assert course.id == "a"


async def test_get_course_missing_raises(service: CourseService) -> None:
    with pytest.raises(CourseNotFoundError):
        await service.get_course("missing")
