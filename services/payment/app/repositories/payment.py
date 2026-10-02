"""Data-access layer for payments — the only place that talks to the DB session."""

from collections.abc import Sequence
from datetime import UTC, datetime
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
        status: PaymentStatus = PaymentStatus.PENDING,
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

    async def get(self, payment_id: UUID) -> Payment | None:
        """Платёж по id; None, если такого нет."""
        return await self._session.get(Payment, payment_id)

    async def set_provider_id(self, payment: Payment, provider_payment_id: str) -> Payment:
        """Запомнить id платежа у провайдера (по нему сверяются уведомления)."""
        payment.provider_payment_id = provider_payment_id
        await self._session.flush()
        return payment

    async def mark_paid(self, payment: Payment) -> Payment:
        """Отметить платёж оплаченным. Момент оплаты ставим сами: у провайдера
        он свой, а нам важен тот, после которого выдан доступ."""
        payment.status = PaymentStatus.PAID
        payment.paid_at = datetime.now(UTC)
        await self._session.flush()
        return payment

    async def mark_failed(self, payment: Payment) -> Payment:
        """Отметить платёж неудавшимся (отказ банка, отмена, истёкший срок)."""
        payment.status = PaymentStatus.FAILED
        await self._session.flush()
        return payment
