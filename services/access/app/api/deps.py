"""FastAPI dependency wiring: settings, session, current user id, internal auth."""

from typing import Annotated
from uuid import UUID

from fastapi import Depends, Header
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.config import Settings, get_settings
from app.core.exceptions import InternalAuthError, InvalidTokenError
from app.core.security import TokenDecodeError, decode_access_token
from app.db.session import get_session
from app.repositories.access_grant import AccessGrantRepository
from app.services.access import AccessService

SettingsDep = Annotated[Settings, Depends(get_settings)]
SessionDep = Annotated[AsyncSession, Depends(get_session)]

_bearer_scheme = HTTPBearer(auto_error=False)
BearerDep = Annotated[HTTPAuthorizationCredentials | None, Depends(_bearer_scheme)]


def get_access_service(session: SessionDep) -> AccessService:
    """Assemble the access service for the current request."""
    return AccessService(AccessGrantRepository(session))


AccessServiceDep = Annotated[AccessService, Depends(get_access_service)]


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


def require_internal_token(
    settings: SettingsDep,
    x_internal_token: Annotated[str | None, Header()] = None,
) -> None:
    """Guard service-to-service endpoints with the shared internal token."""
    if x_internal_token != settings.internal_token:
        raise InternalAuthError()


InternalAuthDep = Depends(require_internal_token)
