"""create courses table

Revision ID: 0001
Revises:
Create Date: 2026-07-11
"""

from collections.abc import Sequence

import sqlalchemy as sa
from alembic import op
from sqlalchemy.dialects import postgresql

revision: str = "0001"
down_revision: str | None = None
branch_labels: str | Sequence[str] | None = None
depends_on: str | Sequence[str] | None = None

# create_type=False: the type is created/dropped explicitly below so that
# create_table / drop_table do not also try to emit CREATE/DROP TYPE.
course_status = postgresql.ENUM("open", "soon", name="course_status", create_type=False)


def upgrade() -> None:
    course_status.create(op.get_bind(), checkfirst=True)
    op.create_table(
        "courses",
        sa.Column("id", sa.String(length=64), primary_key=True),
        sa.Column("title", sa.String(length=200), nullable=False),
        sa.Column("price_full", sa.Integer(), nullable=False),
        sa.Column("price_installment", sa.Integer(), nullable=True),
        sa.Column("status", course_status, nullable=False),
        sa.Column("closes_at", sa.Date(), nullable=False),
    )


def downgrade() -> None:
    op.drop_table("courses")
    course_status.drop(op.get_bind(), checkfirst=True)
