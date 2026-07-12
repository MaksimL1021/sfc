"""add provider_payment_id to payments

Adds the acquirer's payment id (T-Bank ``PaymentId``), looked up by the webhook /
status poll to confirm a purchase. Also flips the ``status`` server default from
``paid`` (the old synchronous mock) to ``pending`` (SBP starts unpaid).

Revision ID: 0002
Revises: 0001
Create Date: 2026-07-12
"""

from collections.abc import Sequence

import sqlalchemy as sa
from alembic import op

revision: str = "0002"
down_revision: str | None = "0001"
branch_labels: str | Sequence[str] | None = None
depends_on: str | Sequence[str] | None = None


def upgrade() -> None:
    op.add_column("payments", sa.Column("provider_payment_id", sa.String(length=64), nullable=True))
    op.create_index(
        "ix_payments_provider_payment_id", "payments", ["provider_payment_id"]
    )
    op.alter_column("payments", "status", server_default="pending")


def downgrade() -> None:
    op.alter_column("payments", "status", server_default="paid")
    op.drop_index("ix_payments_provider_payment_id", table_name="payments")
    op.drop_column("payments", "provider_payment_id")
