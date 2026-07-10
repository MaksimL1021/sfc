"""Notification service request schemas (the contract auth/user send it)."""

from pydantic import BaseModel, EmailStr, Field


class VerifyEmailNotification(BaseModel):
    """Ask the notification service to send an email-verification message.

    Used both for registration and for changing the account email — only the
    ``verify_url`` (which carries the one-time token) differs between the two.
    """

    email: EmailStr
    full_name: str = Field(min_length=1, max_length=200)
    verify_url: str = Field(min_length=1, max_length=2048)


class PasswordResetNotification(BaseModel):
    """Ask the notification service to send a password-reset message."""

    email: EmailStr
    full_name: str = Field(min_length=1, max_length=200)
    reset_url: str = Field(min_length=1, max_length=2048)
