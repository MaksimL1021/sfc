"""Client for the course service — payment reads the catalogue to price a purchase.

Kept behind a Protocol so the payment service can be unit-tested with a fake.
"""

from typing import Protocol

import httpx

from app.core.config import Settings
from sfc_schemas.course import CourseSchema


class CourseNotFound(Exception):
    """Raised when the course service reports the id does not exist (404)."""


class CourseClient(Protocol):
    """Reads a single course from the course service."""

    async def get_course(self, course_id: str) -> CourseSchema:
        """Return the course, or raise CourseNotFound."""
        ...


class HttpCourseClient:
    """Talks to the course service over HTTP."""

    def __init__(self, settings: Settings) -> None:
        self._base_url = settings.course_url.rstrip("/")

    async def get_course(self, course_id: str) -> CourseSchema:
        async with httpx.AsyncClient(timeout=10.0) as client:
            response = await client.get(f"{self._base_url}/courses/{course_id}")
        if response.status_code == httpx.codes.NOT_FOUND:
            raise CourseNotFound(course_id)
        response.raise_for_status()
        return CourseSchema.model_validate(response.json())
