"""Payment ORM model — the ledger of course purchases."""

import uuid
from datetime import datetime

from sqlalchemy import DateTime, Enum, Integer, String, func
from sqlalchemy.orm import Mapped, mapped_column

from app.db.base import Base
from sfc_schemas.payment import PaymentKind, PaymentStatus


class Payment(Base):
    """A single purchase (one-time or a monthly instalment)."""

    __tablename__ = "payments"

    id: Mapped[uuid.UUID] = mapped_column(primary_key=True, default=uuid.uuid4)
    user_id: Mapped[uuid.UUID] = mapped_column(index=True)
    course_id: Mapped[str] = mapped_column(String(64))
    amount: Mapped[int] = mapped_column(Integer)
    kind: Mapped[PaymentKind] = mapped_column(
        Enum(PaymentKind, name="payment_kind", values_callable=lambda e: [m.value for m in e]),
    )
    status: Mapped[PaymentStatus] = mapped_column(
        Enum(PaymentStatus, name="payment_status", values_callable=lambda e: [m.value for m in e]),
        default=PaymentStatus.PENDING,
    )
    # Acquirer's payment id (T-Bank ``PaymentId``); set right after Init. Looked up
    # by the webhook / status poll to confirm the purchase. NULL until Init returns.
    provider_payment_id: Mapped[str | None] = mapped_column(String(64), index=True)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now())
