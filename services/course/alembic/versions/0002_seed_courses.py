"""seed catalogue courses

Seeds the launch catalogue with the same commercial fields the frontend mock
carried (ids/prices/close date). Editorial content stays on the frontend, keyed
by these ids.

Revision ID: 0002
Revises: 0001
Create Date: 2026-07-11
"""

from collections.abc import Sequence
from datetime import date

import sqlalchemy as sa
from alembic import op
from sqlalchemy.dialects import postgresql

revision: str = "0002"
down_revision: str | None = "0001"
branch_labels: str | Sequence[str] | None = None
depends_on: str | Sequence[str] | None = None

_CLOSES_AT = date(2027, 6, 20)

_COURSES = [
    {
        "id": "ege-full-2027",
        "title": "ЕГЭ по информатике под ключ",
        "price_full": 50000,
        "price_installment": 6000,
        "status": "open",
        "closes_at": _CLOSES_AT,
    },
    {
        "id": "ege-part2-2027",
        "title": "Курс по второй части",
        "price_full": 29000,
        "price_installment": None,
        "status": "open",
        "closes_at": _CLOSES_AT,
    },
    {
        "id": "ege-intensive-2027",
        "title": "Интенсив перед экзаменом",
        "price_full": 14000,
        "price_installment": None,
        "status": "open",
        "closes_at": _CLOSES_AT,
    },
]


def upgrade() -> None:
    courses = sa.table(
        "courses",
        sa.column("id", sa.String),
        sa.column("title", sa.String),
        sa.column("price_full", sa.Integer),
        sa.column("price_installment", sa.Integer),
        # Use the enum type (not plain VARCHAR) so the bind casts to course_status;
        # Postgres won't implicitly coerce text → enum in a parameterized INSERT.
        sa.column(
            "status",
            postgresql.ENUM("open", "soon", name="course_status", create_type=False),
        ),
        sa.column("closes_at", sa.Date),
    )
    op.bulk_insert(courses, _COURSES)


def downgrade() -> None:
    ids = tuple(course["id"] for course in _COURSES)
    op.execute(
        sa.text("DELETE FROM courses WHERE id IN :ids").bindparams(
            sa.bindparam("ids", value=ids, expanding=True)
        )
    )
