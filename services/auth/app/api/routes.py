"""Auth HTTP endpoints. Routes stay thin — they only translate to/from schemas."""

from typing import Annotated

from fastapi import APIRouter, Body, status

from app.api.deps import AuthServiceDep, CurrentUserDep
from sfc_schemas.common import ErrorResponse
from sfc_schemas.token import TokenPair
from sfc_schemas.user import UserCreate, UserLogin, UserSchema

router = APIRouter(prefix="/auth", tags=["auth"])


@router.post(
    "/register",
    response_model=UserSchema,
    status_code=status.HTTP_201_CREATED,
    responses={status.HTTP_409_CONFLICT: {"model": ErrorResponse}},
)
async def register(data: UserCreate, service: AuthServiceDep) -> UserSchema:
    """Register a new user and return its public representation."""
    user = await service.register(data)
    return UserSchema.model_validate(user)


@router.post(
    "/login",
    response_model=TokenPair,
    responses={status.HTTP_401_UNAUTHORIZED: {"model": ErrorResponse}},
)
async def login(data: UserLogin, service: AuthServiceDep) -> TokenPair:
    """Authenticate with email and password and return a token pair."""
    return await service.authenticate(data)


@router.get("/me", response_model=UserSchema)
async def read_me(current_user: CurrentUserDep) -> UserSchema:
    """Return the currently authenticated user."""
    return UserSchema.model_validate(current_user)


@router.post(
    "/refresh",
    response_model=TokenPair,
    responses={status.HTTP_401_UNAUTHORIZED: {"model": ErrorResponse}},
)
async def refresh(
    service: AuthServiceDep, refresh_token: Annotated[str, Body(embed=True)]
) -> TokenPair:
    """Exchange a valid refresh token for a fresh token pair."""
    return await service.refresh(refresh_token)
