"""Data-access layer for users — the only place that talks to the DB session."""

from uuid import UUID

from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.models.user import User


class UserRepository:
    """Read/update access to the profile columns of the users table."""

    def __init__(self, session: AsyncSession) -> None:
        self._session = session

    async def get_by_id(self, user_id: UUID) -> User | None:
        """Return the user with this id, or None."""
        return await self._session.get(User, user_id)

    async def get_by_email(self, email: str) -> User | None:
        """Return the user with this email, or None."""
        result = await self._session.execute(select(User).where(User.email == email))
        return result.scalar_one_or_none()

    async def update_full_name(self, user: User, full_name: str) -> User:
        """Persist a new display name."""
        user.full_name = full_name
        await self._session.flush()
        await self._session.refresh(user)
        return user

    async def update_email(self, user: User, email: str) -> User:
        """Persist a confirmed email change."""
        user.email = email
        await self._session.flush()
        await self._session.refresh(user)
        return user

    async def update_avatar_url(self, user: User, avatar_url: str) -> User:
        """Persist the URL of a freshly uploaded avatar."""
        user.avatar_url = avatar_url
        await self._session.flush()
        await self._session.refresh(user)
        return user
