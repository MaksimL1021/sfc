"""Unit tests for AuthService using in-memory collaborators (no DB, no Redis)."""

import secrets
import uuid
from datetime import UTC, datetime

import pytest
from app.core.config import Settings
from app.core.exceptions import (
    EmailAlreadyExistsError,
    EmailNotVerifiedError,
    InvalidCredentialsError,
    InvalidTokenError,
    InvalidVerificationTokenError,
)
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
            is_verified=False,
            avatar_url=None,
            created_at=datetime.now(UTC),
        )
        self.users[user.id] = user
        return user

    async def mark_verified(self, user: User) -> User:
        user.is_verified = True
        return user


class FakeTokenStore:
    """In-memory one-time verification token store."""

    def __init__(self) -> None:
        self._store: dict[str, uuid.UUID] = {}
        self.last_token: str | None = None

    async def issue(self, user_id: uuid.UUID, ttl_seconds: int) -> str:
        token = secrets.token_urlsafe(8)
        self._store[token] = user_id
        self.last_token = token
        return token

    async def consume(self, token: str) -> uuid.UUID | None:
        return self._store.pop(token, None)


class FakeNotifier:
    """Records verification emails instead of sending them."""

    def __init__(self) -> None:
        self.sent: list[tuple[str, str]] = []

    async def send_verification_email(
        self, *, email: str, full_name: str, verify_url: str
    ) -> None:
        self.sent.append((email, verify_url))


@pytest.fixture
def repo() -> InMemoryUserRepository:
    return InMemoryUserRepository()


@pytest.fixture
def tokens() -> FakeTokenStore:
    return FakeTokenStore()


@pytest.fixture
def notifier() -> FakeNotifier:
    return FakeNotifier()


@pytest.fixture
def service(
    repo: InMemoryUserRepository,
    settings: Settings,
    tokens: FakeTokenStore,
    notifier: FakeNotifier,
) -> AuthService:
    return AuthService(repo, settings, tokens, notifier)


async def _register_and_verify(service: AuthService, tokens: FakeTokenStore) -> None:
    """Register the standard user and follow the emailed verification token."""
    await service.register(REGISTRATION)
    assert tokens.last_token is not None
    await service.verify_email(tokens.last_token)


async def test_register_creates_hashed_user(service: AuthService) -> None:
    user = await service.register(REGISTRATION)
    assert user.email == REGISTRATION.email
    assert user.hashed_password != REGISTRATION.password
    assert user.is_verified is False


async def test_register_sends_verification_email(
    service: AuthService, notifier: FakeNotifier
) -> None:
    await service.register(REGISTRATION)
    assert len(notifier.sent) == 1
    assert notifier.sent[0][0] == REGISTRATION.email


async def test_register_rejects_duplicate_email(service: AuthService) -> None:
    await service.register(REGISTRATION)
    with pytest.raises(EmailAlreadyExistsError):
        await service.register(REGISTRATION)


async def test_login_is_blocked_until_verified(service: AuthService) -> None:
    await service.register(REGISTRATION)
    with pytest.raises(EmailNotVerifiedError):
        await service.authenticate(CREDENTIALS)


async def test_login_succeeds_after_verification(
    service: AuthService, tokens: FakeTokenStore
) -> None:
    await _register_and_verify(service, tokens)
    pair = await service.authenticate(CREDENTIALS)
    assert pair.access_token
    assert pair.refresh_token


async def test_verify_rejects_unknown_token(service: AuthService) -> None:
    await service.register(REGISTRATION)
    with pytest.raises(InvalidVerificationTokenError):
        await service.verify_email("not-a-real-token")


async def test_authenticate_rejects_wrong_password(service: AuthService) -> None:
    await service.register(REGISTRATION)
    with pytest.raises(InvalidCredentialsError):
        await service.authenticate(UserLogin(email=REGISTRATION.email, password="wrong-password"))


async def test_refresh_issues_new_pair_for_verified_user(
    service: AuthService, tokens: FakeTokenStore
) -> None:
    await _register_and_verify(service, tokens)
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
