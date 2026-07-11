"""AccessGrant ORM model — a user's entitlement to a course until a date."""

import uuid
from datetime import date

from sqlalchemy import Date, String, UniqueConstraint, Uuid
from sqlalchemy.orm import Mapped, mapped_column

from app.db.base import Base


class AccessGrant(Base):
    """A user's access to one course, valid through ``access_until``."""

    __tablename__ = "access_grants"
    __table_args__ = (UniqueConstraint("user_id", "course_id", name="uq_access_user_course"),)

    id: Mapped[uuid.UUID] = mapped_column(Uuid, primary_key=True, default=uuid.uuid4)
    user_id: Mapped[uuid.UUID] = mapped_column(Uuid, index=True)
    course_id: Mapped[str] = mapped_column(String(64))
    access_until: Mapped[date] = mapped_column(Date)
