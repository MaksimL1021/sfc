"""payment provider fields

Revision ID: 0002
Revises: 0001
Create Date: 2026-10-02
"""

from collections.abc import Sequence

import sqlalchemy as sa
from alembic import op

revision: str = "0002"
down_revision: str | None = "0001"
branch_labels: str | Sequence[str] | None = None
depends_on: str | Sequence[str] | None = None


def upgrade() -> None:
    # Платёж перестал быть мгновенным: теперь он живёт от «нажал купить» до
    # уведомления банка, поэтому нужны ссылка на платёж у провайдера и момент
    # реального списания. Обе колонки необязательные: у старых строк (mock-оплата)
    # провайдера не было вовсе.
    op.add_column("payments", sa.Column("provider_payment_id", sa.String(length=64), nullable=True))
    op.add_column("payments", sa.Column("paid_at", sa.DateTime(timezone=True), nullable=True))
    # Старые записи все оплачены — проставим им момент оплаты по дате создания,
    # иначе история покупок покажет «оплачен, дата неизвестна».
    op.execute("UPDATE payments SET paid_at = created_at WHERE status = 'paid'")


def downgrade() -> None:
    op.drop_column("payments", "paid_at")
    op.drop_column("payments", "provider_payment_id")
