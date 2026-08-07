"""Shared Pydantic schemas exposed to every SFC microservice."""

from sfc_schemas.access import AccessGrantRequest, AccessGrantSchema
from sfc_schemas.common import ErrorResponse, MessageResponse, ORMModel
from sfc_schemas.course import CourseSchema, CourseStatus
from sfc_schemas.notification import PasswordResetNotification, VerifyEmailNotification
from sfc_schemas.payment import PaymentCreate, PaymentKind, PaymentSchema, PaymentStatus
from sfc_schemas.progress import ProgressFlagUpdate, ProgressNamespace, ProgressState
from sfc_schemas.token import TokenPair, TokenPayload
from sfc_schemas.user import (
    ConfirmEmailCodeRequest,
    EmailChangeRequest,
    ForgotPasswordRequest,
    ResendVerificationRequest,
    ResetPasswordRequest,
    UserCreate,
    UserLogin,
    UserSchema,
    UserUpdate,
    VerifyEmailCodeRequest,
)

__all__ = [
    "AccessGrantRequest",
    "AccessGrantSchema",
    "ConfirmEmailCodeRequest",
    "CourseSchema",
    "CourseStatus",
    "EmailChangeRequest",
    "ErrorResponse",
    "ForgotPasswordRequest",
    "MessageResponse",
    "ORMModel",
    "PasswordResetNotification",
    "PaymentCreate",
    "PaymentKind",
    "PaymentSchema",
    "PaymentStatus",
    "ProgressFlagUpdate",
    "ProgressNamespace",
    "ProgressState",
    "ResendVerificationRequest",
    "ResetPasswordRequest",
    "TokenPair",
    "TokenPayload",
    "UserCreate",
    "UserLogin",
    "UserSchema",
    "UserUpdate",
    "VerifyEmailCodeRequest",
    "VerifyEmailNotification",
]
