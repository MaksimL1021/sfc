"""User HTTP endpoints. Routes stay thin — they only translate to/from schemas."""

from typing import Annotated

from fastapi import APIRouter, File, UploadFile, status

from app.api.deps import CurrentUserDep, UserServiceDep
from sfc_schemas.common import ErrorResponse, MessageResponse
from sfc_schemas.user import (
    EmailChangeRequest,
    UserSchema,
    UserUpdate,
    VerifyTokenRequest,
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
    """Send a confirmation link to a new email; the change applies once confirmed."""
    await service.request_email_change(current_user, data.new_email)
    return MessageResponse(detail="Confirmation link sent to the new address.")


@router.post(
    "/email/confirm",
    response_model=MessageResponse,
    responses={
        status.HTTP_400_BAD_REQUEST: {"model": ErrorResponse},
        status.HTTP_409_CONFLICT: {"model": ErrorResponse},
    },
)
async def confirm_email_change(
    data: VerifyTokenRequest, service: UserServiceDep
) -> MessageResponse:
    """Apply a pending email change from the token in the confirmation email.

    Public on purpose: the token itself authorizes the change, so the link works
    even if opened in a browser without an active session.
    """
    await service.confirm_email_change(data.token)
    return MessageResponse(detail="Email address updated.")


@router.post(
    "/me/avatar",
    response_model=UserSchema,
    responses={
        status.HTTP_413_REQUEST_ENTITY_TOO_LARGE: {"model": ErrorResponse},
        status.HTTP_415_UNSUPPORTED_MEDIA_TYPE: {"model": ErrorResponse},
        status.HTTP_502_BAD_GATEWAY: {"model": ErrorResponse},
    },
)
async def upload_avatar(
    current_user: CurrentUserDep,
    service: UserServiceDep,
    file: Annotated[UploadFile, File(description="Avatar image (PNG, JPEG or WebP)")],
) -> UserSchema:
    """Upload/replace the current user's avatar."""
    data = await file.read()
    user = await service.set_avatar(
        current_user, data=data, content_type=file.content_type or ""
    )
    return UserSchema.model_validate(user)
