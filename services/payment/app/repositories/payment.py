"""Data-access layer for payments — the only place that talks to the DB session."""

from collections.abc import Sequence
from typing import cast
from uuid import UUID

from sqlalchemy import CursorResult, select, update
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

    async def get(self, payment_id: UUID) -> Payment | None:
        """Return one payment by id (used by webhook lookup by OrderId)."""
        return await self._session.get(Payment, payment_id)

    async def get_for_user(self, payment_id: UUID, user_id: UUID) -> Payment | None:
        """Return the caller's own payment, or None (polling)."""
        result = await self._session.execute(
            select(Payment).where(Payment.id == payment_id, Payment.user_id == user_id)
        )
        return result.scalar_one_or_none()

    async def create(
        self,
        *,
        user_id: UUID,
        course_id: str,
        amount: int,
        kind: PaymentKind,
    ) -> Payment:
        """Insert a pending payment row and return it."""
        payment = Payment(
            user_id=user_id,
            course_id=course_id,
            amount=amount,
            kind=kind,
            status=PaymentStatus.PENDING,
        )
        self._session.add(payment)
        await self._session.flush()
        await self._session.refresh(payment)
        return payment

    async def set_provider_payment_id(self, payment: Payment, provider_payment_id: str) -> None:
        """Record the acquirer's payment id after Init."""
        payment.provider_payment_id = provider_payment_id
        await self._session.flush()

    async def mark_paid_if_pending(self, payment_id: UUID) -> bool:
        """Atomically flip pending → paid. Returns True only for the first caller.

        The dedup guard for granting access: a webhook and a status poll (and any
        acquirer retries) race to confirm the same payment, but only the row-count-1
        winner is allowed to grant, so an instalment is never extended twice.
        """
        result = await self._session.execute(
            update(Payment)
            .where(Payment.id == payment_id, Payment.status == PaymentStatus.PENDING)
            .values(status=PaymentStatus.PAID)
        )
        return cast("CursorResult[object]", result).rowcount == 1

    async def refresh(self, payment: Payment) -> None:
        """Reload a payment's columns after a bulk UPDATE bypassed the ORM."""
        await self._session.refresh(payment)

    async def mark_failed(self, payment: Payment) -> None:
        """Mark a still-pending payment as failed (terminal acquirer state)."""
        if payment.status is PaymentStatus.PENDING:
            payment.status = PaymentStatus.FAILED
            await self._session.flush()
