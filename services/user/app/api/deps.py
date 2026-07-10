"""FastAPI dependency wiring: settings, session, current user and services."""

from functools import lru_cache
from typing import Annotated

from fastapi import Depends
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.config import Settings, get_settings
from app.core.exceptions import InvalidTokenError, UserNotFoundError
from app.core.redis_client import get_redis
from app.core.security import TokenDecodeError, decode_access_token
from app.core.tokens import EmailChangeTokenStore, RedisEmailChangeTokenStore
from app.db.session import get_session
from app.models.user import User
from app.repositories.user import UserRepository
from app.services.notification_client import HttpNotificationClient, NotificationClient
from app.services.storage import AvatarStorage, MinioAvatarStorage
from app.services.user import UserService

SettingsDep = Annotated[Settings, Depends(get_settings)]
SessionDep = Annotated[AsyncSession, Depends(get_session)]

_bearer_scheme = HTTPBearer(auto_error=False)
BearerDep = Annotated[HTTPAuthorizationCredentials | None, Depends(_bearer_scheme)]


def get_token_store() -> EmailChangeTokenStore:
    """Email-change token store (overridable in tests)."""
    return RedisEmailChangeTokenStore(get_redis())


def get_notifier(settings: SettingsDep) -> NotificationClient:
    """Notification-service client (overridable in tests)."""
    return HttpNotificationClient(settings)


@lru_cache
def get_storage() -> AvatarStorage:
    """Shared avatar object-store client (overridable in tests)."""
    return MinioAvatarStorage(get_settings())


TokenStoreDep = Annotated[EmailChangeTokenStore, Depends(get_token_store)]
NotifierDep = Annotated[NotificationClient, Depends(get_notifier)]
StorageDep = Annotated[AvatarStorage, Depends(get_storage)]


def get_user_repository(session: SessionDep) -> UserRepository:
    """The users repository bound to the request session."""
    return UserRepository(session)


UserRepositoryDep = Annotated[UserRepository, Depends(get_user_repository)]


def get_user_service(
    repo: UserRepositoryDep,
    settings: SettingsDep,
    tokens: TokenStoreDep,
    notifier: NotifierDep,
    storage: StorageDep,
) -> UserService:
    """Assemble the user service for the current request."""
    return UserService(repo, settings, tokens, notifier, storage)


UserServiceDep = Annotated[UserService, Depends(get_user_service)]


async def get_current_user(
    credentials: BearerDep, repo: UserRepositoryDep, settings: SettingsDep
) -> User:
    """Resolve the authenticated user from a Bearer access token issued by auth."""
    if credentials is None:
        raise InvalidTokenError("Not authenticated")
    try:
        payload = decode_access_token(credentials.credentials, settings)
    except TokenDecodeError as exc:
        raise InvalidTokenError(str(exc)) from exc
    user = await repo.get_by_id(payload.sub)
    if user is None:
        raise UserNotFoundError()
    return user


CurrentUserDep = Annotated[User, Depends(get_current_user)]
