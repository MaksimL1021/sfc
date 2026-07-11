"""Data-access layer for courses — the only place that talks to the DB session."""

from collections.abc import Sequence

from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.models.course import Course


class CourseRepository:
    """Read access to the courses catalogue."""

    def __init__(self, session: AsyncSession) -> None:
        self._session = session

    async def list_all(self) -> Sequence[Course]:
        """Return every catalogue course, ordered by price (lineup order)."""
        result = await self._session.execute(select(Course).order_by(Course.price_full.desc()))
        return result.scalars().all()

    async def get_by_id(self, course_id: str) -> Course | None:
        """Return the course with this id, or None."""
        return await self._session.get(Course, course_id)
