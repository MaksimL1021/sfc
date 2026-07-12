"""Payment schemas shared between the payment service and its callers.

Payments are the ledger of purchases. On launch the flow is a dev *mock*: a
created payment is immediately ``paid`` and grants access. The ``status`` enum
already carries ``pending``/``failed`` so a real provider can slot in later
without changing the contract.
"""

from datetime import datetime
from enum import StrEnum
from uuid import UUID

from pydantic import Field

from sfc_schemas.common import ORMModel


class PaymentKind(StrEnum):
    """How the course was paid for."""

    FULL = "full"
    INSTALLMENT = "installment"


class PaymentStatus(StrEnum):
    """Lifecycle of a payment (mock flow only ever produces ``paid``)."""

    PENDING = "pending"
    PAID = "paid"
    FAILED = "failed"


class PaymentCreate(ORMModel):
    """Request to buy (or renew) a course."""

    course_id: str = Field(max_length=64)
    kind: PaymentKind


class PaymentSchema(ORMModel):
    """A single payment row (purchase-history entry)."""

    id: UUID
    course_id: str
    amount: int
    kind: PaymentKind
    status: PaymentStatus
    created_at: datetime


class PaymentIntentSchema(ORMModel):
    """Response to *creating* a payment: the pending purchase plus how to pay it.

    SBP is asynchronous — the payment starts ``pending`` and the caller shows the
    QR (``qr_svg``) until a webhook / status poll flips it to ``paid``. ``payment_url``
    is the same-device fallback link (open the bank app directly). Access is granted
    only once the payment is confirmed, never here.
    """

    id: UUID
    course_id: str
    amount: int
    kind: PaymentKind
    status: PaymentStatus
    created_at: datetime
    # SVG QR image (SBP) returned by the acquirer; rendered as an <img> data-URI.
    qr_svg: str
    # Same-device payment link (open the bank app directly).
    payment_url: str
