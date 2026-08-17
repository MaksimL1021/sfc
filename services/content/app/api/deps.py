"""FastAPI dependency wiring: settings, session, current user id, service."""

from datetime import date
from typing import Annotated
from uuid import UUID

import httpx
from fastapi import Depends
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.config import Settings, get_settings
from app.core.exceptions import ForbiddenError, InvalidTokenError
from app.core.security import TokenDecodeError, decode_access_token
from app.db.session import get_session
from app.repositories.task import ContentTaskRepository
from app.services.access_client import HttpAccessClient
from app.services.content import ContentService

SettingsDep = Annotated[Settings, Depends(get_settings)]
SessionDep = Annotated[AsyncSession, Depends(get_session)]

_bearer_scheme = HTTPBearer(auto_error=False)
BearerDep = Annotated[HTTPAuthorizationCredentials | None, Depends(_bearer_scheme)]


def get_content_service(session: SessionDep, settings: SettingsDep) -> ContentService:
    """Assemble the content service for the current request."""
    return ContentService(ContentTaskRepository(session), settings)


ContentServiceDep = Annotated[ContentService, Depends(get_content_service)]


def get_current_user_id(credentials: BearerDep, settings: SettingsDep) -> UUID:
    """Resolve the caller's user id from a Bearer access token issued by auth."""
    if credentials is None:
        raise InvalidTokenError("Not authenticated")
    try:
        payload = decode_access_token(credentials.credentials, settings)
    except TokenDecodeError as exc:
        raise InvalidTokenError(str(exc)) from exc
    return payload.sub


CurrentUserIdDep = Annotated[UUID, Depends(get_current_user_id)]


async def require_course_access(course: str, credentials: BearerDep, settings: SettingsDep) -> None:
    """Gate: the caller must hold an ACTIVE access grant for ``course`` (content is
    paid). The grant is read from the access service by forwarding the token."""
    if credentials is None:
        raise InvalidTokenError("Not authenticated")
    try:
        grants = await HttpAccessClient(settings).list_access(credentials.credentials)
    except httpx.HTTPError as exc:
        raise ForbiddenError("Не удалось проверить доступ") from exc
    today = date.today()
    if not any(grant.course_id == course and grant.access_until >= today for grant in grants):
        raise ForbiddenError()


CourseAccessDep = Annotated[None, Depends(require_course_access)]
