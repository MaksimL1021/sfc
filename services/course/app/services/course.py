"""Course service — catalogue reads. Thin over the repository for now."""

from collections.abc import Sequence

from app.core.exceptions import CourseNotFoundError
from app.models.course import Course
from app.repositories.course import CourseRepository


class CourseService:
    """Business layer for the read-only course catalogue."""

    def __init__(self, repo: CourseRepository) -> None:
        self._repo = repo

    async def list_courses(self) -> Sequence[Course]:
        """Return the whole catalogue."""
        return await self._repo.list_all()

    async def get_course(self, course_id: str) -> Course:
        """Return one course or raise CourseNotFoundError."""
        course = await self._repo.get_by_id(course_id)
        if course is None:
            raise CourseNotFoundError()
        return course
