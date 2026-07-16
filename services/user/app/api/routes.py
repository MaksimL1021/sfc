"""User HTTP endpoints. Routes stay thin — they only translate to/from schemas."""

from fastapi import APIRouter, status

from app.api.deps import CurrentUserDep, UserServiceDep
from sfc_schemas.common import ErrorResponse, MessageResponse
from sfc_schemas.user import (
    ConfirmEmailCodeRequest,
    EmailChangeRequest,
    UserSchema,
    UserUpdate,
)

router = APIRouter(prefix="/users", tags=["users"])


@router.get("/me", response_model=UserSchema)
async def read_me(current_user: CurrentUserDep) -> UserSchema:
    """Return the current user's profile."""
    return UserSchema.model_validate(current_user)


@router.patch("/me", response_model=UserSchema)
async def update_me(
    data: UserUpdate, current_user: CurrentUserDep, service: UserServiceDep
) -> UserSchema:
    """Update the current user's display name."""
    user = await service.update_name(current_user, data.full_name)
    return UserSchema.model_validate(user)


@router.post(
    "/me/email",
    response_model=MessageResponse,
    responses={
        status.HTTP_400_BAD_REQUEST: {"model": ErrorResponse},
        status.HTTP_409_CONFLICT: {"model": ErrorResponse},
    },
)
async def request_email_change(
    data: EmailChangeRequest, current_user: CurrentUserDep, service: UserServiceDep
) -> MessageResponse:
    """Send a confirmation code to a new email; the change applies once confirmed."""
    await service.request_email_change(current_user, data.new_email)
    return MessageResponse(detail="Confirmation code sent to the new address.")


@router.post(
    "/me/email/confirm",
    response_model=UserSchema,
    responses={
        status.HTTP_400_BAD_REQUEST: {"model": ErrorResponse},
        status.HTTP_409_CONFLICT: {"model": ErrorResponse},
    },
)
async def confirm_email_change(
    data: ConfirmEmailCodeRequest, current_user: CurrentUserDep, service: UserServiceDep
) -> UserSchema:
    """Apply the current user's pending email change from the six-digit code."""
    user = await service.confirm_email_change(current_user, data.code)
    return UserSchema.model_validate(user)
