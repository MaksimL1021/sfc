"""HTTP error contract for the course service."""

from fastapi import HTTPException, status


class CourseNotFoundError(HTTPException):
    """Raised when a course id does not exist in the catalogue."""

    def __init__(self) -> None:
        super().__init__(status.HTTP_404_NOT_FOUND, "Course not found")
