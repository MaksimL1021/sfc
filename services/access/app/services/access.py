"""Access service — the authority on course entitlements.

A ``full`` payment grants access straight to the course close date. An
``installment`` payment extends access by one month from the later of today and
the current expiry, never past the close date.
"""

from collections.abc import Sequence
from datetime import date
from uuid import UUID

from app.core.dates import add_month
from app.models.access_grant import AccessGrant
from app.repositories.access_grant import AccessGrantRepository
from sfc_schemas.access import AccessGrantRequest
from sfc_schemas.payment import PaymentKind


class AccessService:
    """Business layer for reading and granting access."""

    def __init__(self, repo: AccessGrantRepository) -> None:
        self._repo = repo

    async def list_my_access(self, user_id: UUID) -> Sequence[AccessGrant]:
        """Return every access grant for the current user."""
        return await self._repo.list_for_user(user_id)

    async def grant(self, request: AccessGrantRequest, today: date | None = None) -> AccessGrant:
        """Grant or extend access for a paid course and return the updated grant."""
        today = today or date.today()
        if request.kind is PaymentKind.FULL:
            access_until = request.closes_at
        else:
            existing = await self._repo.get(request.user_id, request.course_id)
            base = max(existing.access_until, today) if existing is not None else today
            access_until = min(add_month(base), request.closes_at)
        return await self._repo.upsert(request.user_id, request.course_id, access_until)
