"""Shared Pydantic schemas exposed to every SFC microservice."""

from sfc_schemas.common import ErrorResponse, MessageResponse, ORMModel
from sfc_schemas.notification import VerifyEmailNotification
from sfc_schemas.token import TokenPair, TokenPayload
from sfc_schemas.user import (
    EmailChangeRequest,
    ResendVerificationRequest,
    UserCreate,
    UserLogin,
    UserSchema,
    UserUpdate,
    VerifyTokenRequest,
)

__all__ = [
    "EmailChangeRequest",
    "ErrorResponse",
    "MessageResponse",
    "ORMModel",
    "ResendVerificationRequest",
    "TokenPair",
    "TokenPayload",
    "UserCreate",
    "UserLogin",
    "UserSchema",
    "UserUpdate",
    "VerifyEmailNotification",
    "VerifyTokenRequest",
]
