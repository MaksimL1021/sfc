"""Unit tests for UserService using in-memory collaborators (no DB/Redis/MinIO)."""

import uuid
from datetime import UTC, datetime

import pytest
from app.core.config import Settings
from app.core.exceptions import (
    AvatarTooLargeError,
    EmailAlreadyExistsError,
    InvalidEmailChangeTokenError,
    SameEmailError,
    UnsupportedAvatarError,
)
from app.core.tokens import PendingEmailChange
from app.models.user import User
from app.repositories.user import UserRepository
from app.services.user import UserService

from sfc_schemas.user import UserRole


class InMemoryUserRepository(UserRepository):
    """UserRepository backed by a dict so service logic is testable without a DB."""

    def __init__(self) -> None:  # noqa: D107 - intentionally skips the DB session ctor
        self.users: dict[uuid.UUID, User] = {}

    def add(self, *, email: str, full_name: str = "Ann") -> User:
        user = User(
            id=uuid.uuid4(),
            email=email,
            full_name=full_name,
            role=UserRole.STUDENT,
            is_active=True,
            is_verified=True,
            avatar_url=None,
            created_at=datetime.now(UTC),
        )
        self.users[user.id] = user
        return user

    async def get_by_id(self, user_id: uuid.UUID) -> User | None:
        return self.users.get(user_id)

    async def get_by_email(self, email: str) -> User | None:
        return next((u for u in self.users.values() if u.email == email), None)

    async def update_full_name(self, user: User, full_name: str) -> User:
        user.full_name = full_name
        return user

    async def update_email(self, user: User, email: str) -> User:
        user.email = email
        return user

    async def update_avatar_url(self, user: User, avatar_url: str) -> User:
        user.avatar_url = avatar_url
        return user


class FakeTokenStore:
    """In-memory email-change token store, exposing the last token issued."""

    def __init__(self) -> None:
        self._store: dict[str, PendingEmailChange] = {}
        self.last_token: str | None = None

    async def issue(self, change: PendingEmailChange, ttl_seconds: int) -> str:
        token = uuid.uuid4().hex
        self._store[token] = change
        self.last_token = token
        return token

    async def consume(self, token: str) -> PendingEmailChange | None:
        return self._store.pop(token, None)


class FakeNotifier:
    """Records verification emails instead of sending them."""

    def __init__(self) -> None:
        self.sent: list[tuple[str, str]] = []

    async def send_verification_email(
        self, *, email: str, full_name: str, verify_url: str
    ) -> None:
        self.sent.append((email, verify_url))


class FakeStorage:
    """Records avatar uploads and returns a deterministic URL."""

    def __init__(self) -> None:
        self.saved: list[tuple[uuid.UUID, int, str]] = []

    async def save(self, *, user_id: uuid.UUID, data: bytes, ext: str, content_type: str) -> str:
        self.saved.append((user_id, len(data), ext))
        return f"/media/avatars/{user_id}.{ext}?v=1"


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
def storage() -> FakeStorage:
    return FakeStorage()


@pytest.fixture
def service(
    repo: InMemoryUserRepository,
    settings: Settings,
    tokens: FakeTokenStore,
    notifier: FakeNotifier,
    storage: FakeStorage,
) -> UserService:
    return UserService(repo, settings, tokens, notifier, storage)


async def test_update_name(service: UserService, repo: InMemoryUserRepository) -> None:
    user = repo.add(email="ann@example.com")
    updated = await service.update_name(user, "New Name")
    assert updated.full_name == "New Name"


async def test_email_change_rejects_same_email(
    service: UserService, repo: InMemoryUserRepository
) -> None:
    user = repo.add(email="ann@example.com")
    with pytest.raises(SameEmailError):
        await service.request_email_change(user, "ann@example.com")


async def test_email_change_rejects_taken_email(
    service: UserService, repo: InMemoryUserRepository
) -> None:
    user = repo.add(email="ann@example.com")
    repo.add(email="taken@example.com")
    with pytest.raises(EmailAlreadyExistsError):
        await service.request_email_change(user, "taken@example.com")


async def test_email_change_sends_link_to_new_address(
    service: UserService, repo: InMemoryUserRepository, notifier: FakeNotifier
) -> None:
    user = repo.add(email="ann@example.com")
    await service.request_email_change(user, "new@example.com")
    assert notifier.sent[0][0] == "new@example.com"
    assert "confirm-email?token=" in notifier.sent[0][1]
    # Current address is unchanged until the link is confirmed.
    assert user.email == "ann@example.com"


async def test_email_change_confirm_applies(
    service: UserService, repo: InMemoryUserRepository, tokens: FakeTokenStore
) -> None:
    user = repo.add(email="ann@example.com")
    await service.request_email_change(user, "new@example.com")
    assert tokens.last_token is not None
    await service.confirm_email_change(tokens.last_token)
    assert user.email == "new@example.com"


async def test_email_change_confirm_rejects_bad_token(service: UserService) -> None:
    with pytest.raises(InvalidEmailChangeTokenError):
        await service.confirm_email_change("nope")


async def test_avatar_rejects_unsupported_type(
    service: UserService, repo: InMemoryUserRepository
) -> None:
    user = repo.add(email="ann@example.com")
    with pytest.raises(UnsupportedAvatarError):
        await service.set_avatar(user, data=b"gif", content_type="image/gif")


async def test_avatar_rejects_oversized_file(
    service: UserService, repo: InMemoryUserRepository
) -> None:
    user = repo.add(email="ann@example.com")
    with pytest.raises(AvatarTooLargeError):
        await service.set_avatar(user, data=b"x" * 2048, content_type="image/png")


async def test_avatar_upload_sets_url(
    service: UserService, repo: InMemoryUserRepository, storage: FakeStorage
) -> None:
    user = repo.add(email="ann@example.com")
    updated = await service.set_avatar(user, data=b"png-bytes", content_type="image/png")
    assert updated.avatar_url is not None
    assert updated.avatar_url.startswith(f"/media/avatars/{user.id}.png")
    assert storage.saved[0][2] == "png"
