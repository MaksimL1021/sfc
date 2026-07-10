"""Notification HTTP endpoints. Routes stay thin — translate to/from schemas."""

from fastapi import APIRouter, status

from app.api.deps import NotificationServiceDep
from sfc_schemas.common import ErrorResponse, MessageResponse
from sfc_schemas.notification import PasswordResetNotification, VerifyEmailNotification

router = APIRouter(prefix="/notifications", tags=["notifications"])


@router.post(
    "/verify-email",
    response_model=MessageResponse,
    status_code=status.HTTP_202_ACCEPTED,
    responses={status.HTTP_502_BAD_GATEWAY: {"model": ErrorResponse}},
)
async def send_verification_email(
    data: VerifyEmailNotification, service: NotificationServiceDep
) -> MessageResponse:
    """Render and deliver an email-verification message to the given address."""
    await service.send_verification_email(data)
    return MessageResponse(detail="Verification email sent")


@router.post(
    "/reset-password",
    response_model=MessageResponse,
    status_code=status.HTTP_202_ACCEPTED,
    responses={status.HTTP_502_BAD_GATEWAY: {"model": ErrorResponse}},
)
async def send_password_reset_email(
    data: PasswordResetNotification, service: NotificationServiceDep
) -> MessageResponse:
    """Render and deliver a password-reset message to the given address."""
    await service.send_password_reset_email(data)
    return MessageResponse(detail="Password reset email sent")
