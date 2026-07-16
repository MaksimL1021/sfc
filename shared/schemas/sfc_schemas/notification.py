"""Notification service request schemas (the contract auth/user send it)."""

from pydantic import BaseModel, EmailStr, Field

from sfc_schemas.common import CONFIRMATION_CODE_PATTERN


class VerifyEmailNotification(BaseModel):
    """Ask the notification service to send an email-verification message.

    Used both for registration and for changing the account email — the
    ``code`` is the six-digit confirmation the user types back into the site.
    """

    email: EmailStr
    full_name: str = Field(min_length=1, max_length=200)
    code: str = Field(pattern=CONFIRMATION_CODE_PATTERN)


class PasswordResetNotification(BaseModel):
    """Ask the notification service to send a password-reset message."""

    email: EmailStr
    full_name: str = Field(min_length=1, max_length=200)
    code: str = Field(pattern=CONFIRMATION_CODE_PATTERN)
