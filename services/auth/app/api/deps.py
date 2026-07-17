"""FastAPI dependency wiring: settings, db session, service and current user."""

from typing import Annotated

from fastapi import Depends
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.config import Settings, get_settings
from app.core.exceptions import InvalidTokenError
from app.core.redis_client import get_redis
from app.core.security import ACCESS_TOKEN, TokenDecodeError, decode_token
from app.core.tokens import RESET_PREFIX, CodeStore, RedisCodeStore
from app.db.session import get_session
from app.models.user import User
from app.repositories.user import UserRepository
from app.services.auth import AuthService
from app.services.notification_client import HttpNotificationClient, NotificationClient

SettingsDep = Annotated[Settings, Depends(get_settings)]
SessionDep = Annotated[AsyncSession, Depends(get_session)]

_bearer_scheme = HTTPBearer(auto_error=False)
BearerDep = Annotated[HTTPAuthorizationCredentials | None, Depends(_bearer_scheme)]


def get_code_store() -> CodeStore:
    """Email-verification code store (overridable in tests)."""
    return RedisCodeStore(get_redis())


def get_reset_code_store() -> CodeStore:
    """Password-reset code store, on its own key namespace (overridable in tests)."""
    return RedisCodeStore(get_redis(), RESET_PREFIX)


def get_notifier(settings: SettingsDep) -> NotificationClient:
    """Notification-service client (overridable in tests)."""
    return HttpNotificationClient(settings)


CodeStoreDep = Annotated[CodeStore, Depends(get_code_store)]
ResetCodeStoreDep = Annotated[CodeStore, Depends(get_reset_code_store)]
NotifierDep = Annotated[NotificationClient, Depends(get_notifier)]


def get_auth_service(
    session: SessionDep,
    settings: SettingsDep,
    codes: CodeStoreDep,
    reset_codes: ResetCodeStoreDep,
    notifier: NotifierDep,
) -> AuthService:
    """Assemble the auth service for the current request."""
    return AuthService(UserRepository(session), settings, codes, reset_codes, notifier)


AuthServiceDep = Annotated[AuthService, Depends(get_auth_service)]


async def get_current_user(
    credentials: BearerDep, service: AuthServiceDep, settings: SettingsDep
) -> User:
    """Resolve and return the authenticated, active user from a Bearer access token."""
    if credentials is None:
        raise InvalidTokenError("Not authenticated")
    try:
        payload = decode_token(credentials.credentials, ACCESS_TOKEN, settings)
    except TokenDecodeError as exc:
        raise InvalidTokenError(str(exc)) from exc
    return await service.get_active_user(payload.sub)


CurrentUserDep = Annotated[User, Depends(get_current_user)]
