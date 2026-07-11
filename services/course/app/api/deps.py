"""FastAPI dependency wiring: settings, db session and the course service."""

from typing import Annotated

from fastapi import Depends
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.config import Settings, get_settings
from app.db.session import get_session
from app.repositories.course import CourseRepository
from app.services.course import CourseService

SettingsDep = Annotated[Settings, Depends(get_settings)]
SessionDep = Annotated[AsyncSession, Depends(get_session)]


def get_course_service(session: SessionDep) -> CourseService:
    """Assemble the course service for the current request."""
    return CourseService(CourseRepository(session))


CourseServiceDep = Annotated[CourseService, Depends(get_course_service)]
