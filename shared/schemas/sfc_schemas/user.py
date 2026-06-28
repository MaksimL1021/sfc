"""User-facing schemas shared between auth, user and downstream services."""

from datetime import datetime
from enum import StrEnum
from uuid import UUID

from pydantic import BaseModel, EmailStr, Field

from sfc_schemas.common import ORMModel


class UserRole(StrEnum):
    """Coarse access role attached to every user."""

    STUDENT = "student"
    TEACHER = "teacher"
    ADMIN = "admin"


class UserCreate(BaseModel):
    """Registration request payload."""

    email: EmailStr
    password: str = Field(min_length=8, max_length=128)
    full_name: str = Field(min_length=1, max_length=200)


class UserLogin(BaseModel):
    """Login request payload."""

    email: EmailStr
    password: str = Field(min_length=8, max_length=128)


class UserSchema(ORMModel):
    """Public user representation returned by the API (never includes secrets)."""

    id: UUID
    email: EmailStr
    full_name: str
    role: UserRole
    is_active: bool
    created_at: datetime
