"""Data-access layer for access grants — the only place that talks to the DB session."""

from collections.abc import Sequence
from datetime import date
from uuid import UUID

from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.models.access_grant import AccessGrant


class AccessGrantRepository:
    """Read/write access to the access_grants table."""

    def __init__(self, session: AsyncSession) -> None:
        self._session = session

    async def list_for_user(self, user_id: UUID) -> Sequence[AccessGrant]:
        """Return every access grant belonging to a user."""
        result = await self._session.execute(
            select(AccessGrant).where(AccessGrant.user_id == user_id)
        )
        return result.scalars().all()

    async def get(self, user_id: UUID, course_id: str) -> AccessGrant | None:
        """Return the user's grant for one course, or None."""
        result = await self._session.execute(
            select(AccessGrant).where(
                AccessGrant.user_id == user_id, AccessGrant.course_id == course_id
            )
        )
        return result.scalar_one_or_none()

    async def upsert(self, user_id: UUID, course_id: str, access_until: date) -> AccessGrant:
        """Create the grant or extend an existing one to ``access_until``."""
        grant = await self.get(user_id, course_id)
        if grant is None:
            grant = AccessGrant(user_id=user_id, course_id=course_id, access_until=access_until)
            self._session.add(grant)
        else:
            grant.access_until = access_until
        await self._session.flush()
        await self._session.refresh(grant)
        return grant
