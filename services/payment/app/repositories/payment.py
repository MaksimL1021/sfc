"""Data-access layer for payments — the only place that talks to the DB session."""

from collections.abc import Sequence
from uuid import UUID

from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.models.payment import Payment
from sfc_schemas.payment import PaymentKind, PaymentStatus


class PaymentRepository:
    """Read/write access to the payments ledger."""

    def __init__(self, session: AsyncSession) -> None:
        self._session = session

    async def list_for_user(self, user_id: UUID) -> Sequence[Payment]:
        """Return the user's payments, newest first (purchase history)."""
        result = await self._session.execute(
            select(Payment).where(Payment.user_id == user_id).order_by(Payment.created_at.desc())
        )
        return result.scalars().all()

    async def create(
        self,
        *,
        user_id: UUID,
        course_id: str,
        amount: int,
        kind: PaymentKind,
        status: PaymentStatus = PaymentStatus.PAID,
    ) -> Payment:
        """Insert a payment row and return it."""
        payment = Payment(
            user_id=user_id,
            course_id=course_id,
            amount=amount,
            kind=kind,
            status=status,
        )
        self._session.add(payment)
        await self._session.flush()
        await self._session.refresh(payment)
        return payment
