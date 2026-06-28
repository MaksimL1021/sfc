"""Unit tests for AuthService using an in-memory user repository (no DB)."""

import uuid
from datetime import UTC, datetime

import pytest
from app.core.config import Settings
from app.core.exceptions import EmailAlreadyExistsError, InvalidCredentialsError, InvalidTokenError
from app.models.user import User
from app.repositories.user import UserRepository
from app.services.auth import AuthService

from sfc_schemas.user import UserCreate, UserLogin, UserRole

REGISTRATION = UserCreate(email="a@example.com", password="password123", full_name="Ann")
CREDENTIALS = UserLogin(email="a@example.com", password="password123")


class InMemoryUserRepository(UserRepository):
    """UserRepository backed by a dict so service logic is testable without a DB."""

    def __init__(self) -> None:  # noqa: D107 - intentionally skips the DB session ctor
        self.users: dict[uuid.UUID, User] = {}

    async def get_by_email(self, email: str) -> User | None:
        return next((u for u in self.users.values() if u.email == email), None)

    async def get_by_id(self, user_id: uuid.UUID) -> User | None:
        return self.users.get(user_id)

    async def create(self, *, email: str, hashed_password: str, full_name: str) -> User:
        user = User(
            id=uuid.uuid4(),
            email=email,
            hashed_password=hashed_password,
            full_name=full_name,
            role=UserRole.STUDENT,
            is_active=True,
            created_at=datetime.now(UTC),
        )
        self.users[user.id] = user
        return user


@pytest.fixture
def repo() -> InMemoryUserRepository:
    return InMemoryUserRepository()


@pytest.fixture
def service(repo: InMemoryUserRepository, settings: Settings) -> AuthService:
    return AuthService(repo, settings)


async def test_register_creates_hashed_user(service: AuthService) -> None:
    user = await service.register(REGISTRATION)
    assert user.email == REGISTRATION.email
    assert user.hashed_password != REGISTRATION.password


async def test_register_rejects_duplicate_email(service: AuthService) -> None:
    await service.register(REGISTRATION)
    with pytest.raises(EmailAlreadyExistsError):
        await service.register(REGISTRATION)


async def test_authenticate_rejects_wrong_password(service: AuthService) -> None:
    await service.register(REGISTRATION)
    with pytest.raises(InvalidCredentialsError):
        await service.authenticate(UserLogin(email=REGISTRATION.email, password="wrong-password"))


async def test_refresh_issues_new_pair_for_registered_user(service: AuthService) -> None:
    await service.register(REGISTRATION)
    pair = await service.authenticate(CREDENTIALS)
    refreshed = await service.refresh(pair.refresh_token)
    assert refreshed.access_token
    assert refreshed.refresh_token


async def test_get_active_user_returns_registered_user(service: AuthService) -> None:
    created = await service.register(REGISTRATION)
    loaded = await service.get_active_user(created.id)
    assert loaded.id == created.id


async def test_refresh_rejects_garbage_token(service: AuthService) -> None:
    with pytest.raises(InvalidTokenError):
        await service.refresh("not-a-jwt")
