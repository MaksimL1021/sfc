"""User/profile business logic. All rules live here, not in the routes."""

from app.core.config import Settings
from app.core.exceptions import (
    EmailAlreadyExistsError,
    InvalidEmailChangeCodeError,
    SameEmailError,
)
from app.core.tokens import EmailChangeCodeStore, PendingEmailChange
from app.models.user import User
from app.repositories.user import UserRepository
from app.services.notification_client import NotificationClient


class UserService:
    """Coordinates the repository, codes and notifications."""

    def __init__(
        self,
        users: UserRepository,
        settings: Settings,
        codes: EmailChangeCodeStore,
        notifier: NotificationClient,
    ) -> None:
        self._users = users
        self._settings = settings
        self._codes = codes
        self._notifier = notifier

    async def update_name(self, user: User, full_name: str) -> User:
        """Change the user's display name."""
        return await self._users.update_full_name(user, full_name)

    async def request_email_change(self, user: User, new_email: str) -> None:
        """Start an email change: verify the new address is free, then email it a code.

        The account keeps its current email until the code is confirmed.
        """
        if new_email == user.email:
            raise SameEmailError()
        existing = await self._users.get_by_email(new_email)
        if existing is not None:
            raise EmailAlreadyExistsError()

        ttl_seconds = self._settings.email_change_ttl_minutes * 60
        code = await self._codes.issue(
            PendingEmailChange(user_id=user.id, new_email=new_email), ttl_seconds
        )
        await self._notifier.send_verification_email(
            email=new_email, full_name=user.full_name, code=code
        )

    async def confirm_email_change(self, user: User, code: str) -> User:
        """Apply the pending email change for ``user`` from its confirmation code."""
        pending = await self._codes.verify(user.id, code)
        if pending is None:
            raise InvalidEmailChangeCodeError()
        if user.email == pending.new_email:
            return user
        # The address may have been claimed by someone else since the request.
        taken = await self._users.get_by_email(pending.new_email)
        if taken is not None and taken.id != user.id:
            raise EmailAlreadyExistsError()
        return await self._users.update_email(user, pending.new_email)
