"""User/profile business logic. All rules live here, not in the routes."""

from urllib.parse import quote

from app.core.config import Settings
from app.core.exceptions import (
    AvatarStorageError,
    AvatarTooLargeError,
    EmailAlreadyExistsError,
    InvalidEmailChangeTokenError,
    SameEmailError,
    UnsupportedAvatarError,
)
from app.core.tokens import EmailChangeTokenStore, PendingEmailChange
from app.models.user import User
from app.repositories.user import UserRepository
from app.services.notification_client import NotificationClient
from app.services.storage import EXT_BY_CONTENT_TYPE, AvatarStorage, S3Error


class UserService:
    """Coordinates the repository, avatar storage, tokens and notifications."""

    def __init__(
        self,
        users: UserRepository,
        settings: Settings,
        tokens: EmailChangeTokenStore,
        notifier: NotificationClient,
        storage: AvatarStorage,
    ) -> None:
        self._users = users
        self._settings = settings
        self._tokens = tokens
        self._notifier = notifier
        self._storage = storage

    async def update_name(self, user: User, full_name: str) -> User:
        """Change the user's display name."""
        return await self._users.update_full_name(user, full_name)

    async def request_email_change(self, user: User, new_email: str) -> None:
        """Start an email change: verify the new address is free, then email it a link.

        The account keeps its current email until the link is confirmed.
        """
        if new_email == user.email:
            raise SameEmailError()
        existing = await self._users.get_by_email(new_email)
        if existing is not None:
            raise EmailAlreadyExistsError()

        ttl_seconds = self._settings.email_change_ttl_minutes * 60
        token = await self._tokens.issue(
            PendingEmailChange(user_id=user.id, new_email=new_email), ttl_seconds
        )
        base = self._settings.public_base_url.rstrip("/")
        verify_url = f"{base}/confirm-email?token={quote(token)}"
        await self._notifier.send_verification_email(
            email=new_email, full_name=user.full_name, verify_url=verify_url
        )

    async def confirm_email_change(self, token: str) -> None:
        """Apply a pending email change from its one-time confirmation token."""
        pending = await self._tokens.consume(token)
        if pending is None:
            raise InvalidEmailChangeTokenError()
        user = await self._users.get_by_id(pending.user_id)
        if user is None:
            raise InvalidEmailChangeTokenError()
        if user.email == pending.new_email:
            return
        # The address may have been claimed by someone else since the request.
        taken = await self._users.get_by_email(pending.new_email)
        if taken is not None and taken.id != user.id:
            raise EmailAlreadyExistsError()
        await self._users.update_email(user, pending.new_email)

    async def set_avatar(self, user: User, *, data: bytes, content_type: str) -> User:
        """Validate, store an uploaded avatar and record its URL on the user."""
        ext = EXT_BY_CONTENT_TYPE.get(content_type)
        if ext is None:
            raise UnsupportedAvatarError(
                f"Unsupported image type '{content_type}'. Use PNG, JPEG or WebP."
            )
        if len(data) > self._settings.avatar_max_bytes:
            raise AvatarTooLargeError()
        try:
            avatar_url = await self._storage.save(
                user_id=user.id, data=data, ext=ext, content_type=content_type
            )
        except S3Error as exc:
            raise AvatarStorageError() from exc
        return await self._users.update_avatar_url(user, avatar_url)
