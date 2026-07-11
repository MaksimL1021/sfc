"""Course ORM model — the commercial catalogue owned by this service."""

from datetime import date

from sqlalchemy import Date, Enum, Integer, String
from sqlalchemy.orm import Mapped, mapped_column

from app.db.base import Base
from sfc_schemas.course import CourseStatus


class Course(Base):
    """A purchasable course (commercial fields only; editorial content is on the frontend)."""

    __tablename__ = "courses"

    # Stable slug used as the id everywhere (e.g. "ege-full-2027").
    id: Mapped[str] = mapped_column(String(64), primary_key=True)
    title: Mapped[str] = mapped_column(String(200))
    price_full: Mapped[int] = mapped_column(Integer)
    # NULL → the course is one-time only (no monthly instalment).
    price_installment: Mapped[int | None] = mapped_column(Integer, nullable=True)
    status: Mapped[CourseStatus] = mapped_column(
        Enum(CourseStatus, name="course_status", values_callable=lambda e: [m.value for m in e]),
    )
    # Access can never be granted beyond this date.
    closes_at: Mapped[date] = mapped_column(Date)
