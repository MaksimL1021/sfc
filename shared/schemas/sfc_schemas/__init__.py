"""Shared Pydantic schemas exposed to every SFC microservice."""

from sfc_schemas.common import ErrorResponse, MessageResponse, ORMModel
from sfc_schemas.notification import PasswordResetNotification, VerifyEmailNotification
from sfc_schemas.token import TokenPair, TokenPayload
from sfc_schemas.user import (
    EmailChangeRequest,
    ForgotPasswordRequest,
    ResendVerificationRequest,
    ResetPasswordRequest,
    UserCreate,
    UserLogin,
    UserSchema,
    UserUpdate,
    VerifyTokenRequest,
)

__all__ = [
    "EmailChangeRequest",
    "ErrorResponse",
    "ForgotPasswordRequest",
    "MessageResponse",
    "ORMModel",
    "PasswordResetNotification",
    "ResendVerificationRequest",
    "ResetPasswordRequest",
    "TokenPair",
    "TokenPayload",
    "UserCreate",
    "UserLogin",
    "UserSchema",
    "UserUpdate",
    "VerifyEmailNotification",
    "VerifyTokenRequest",
]
