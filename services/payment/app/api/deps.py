"""FastAPI dependency wiring: settings, session, current user id and services."""

from typing import Annotated
from uuid import UUID

from fastapi import Depends
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.config import Settings, get_settings
from app.core.exceptions import InvalidTokenError
from app.core.security import TokenDecodeError, decode_access_token
from app.db.session import get_session
from app.repositories.payment import PaymentRepository
from app.services.access_client import AccessClient, HttpAccessClient
from app.services.course_client import CourseClient, HttpCourseClient
from app.services.payment import PaymentService
from app.services.tbank_client import HttpTBankClient, TBankClient

SettingsDep = Annotated[Settings, Depends(get_settings)]
SessionDep = Annotated[AsyncSession, Depends(get_session)]

_bearer_scheme = HTTPBearer(auto_error=False)
BearerDep = Annotated[HTTPAuthorizationCredentials | None, Depends(_bearer_scheme)]


def get_course_client(settings: SettingsDep) -> CourseClient:
    """Course-service client (overridable in tests)."""
    return HttpCourseClient(settings)


def get_access_client(settings: SettingsDep) -> AccessClient:
    """Access-service client (overridable in tests)."""
    return HttpAccessClient(settings)


def get_tbank_client(settings: SettingsDep) -> TBankClient:
    """T-Bank acquiring client (overridable in tests)."""
    return HttpTBankClient(settings)


CourseClientDep = Annotated[CourseClient, Depends(get_course_client)]
AccessClientDep = Annotated[AccessClient, Depends(get_access_client)]
TBankClientDep = Annotated[TBankClient, Depends(get_tbank_client)]


def get_payment_service(
    session: SessionDep,
    courses: CourseClientDep,
    access: AccessClientDep,
    tbank: TBankClientDep,
) -> PaymentService:
    """Assemble the payment service for the current request."""
    return PaymentService(PaymentRepository(session), courses, access, tbank)


PaymentServiceDep = Annotated[PaymentService, Depends(get_payment_service)]


def get_current_user_id(credentials: BearerDep, settings: SettingsDep) -> UUID:
    """Resolve the caller's user id from a Bearer access token issued by auth."""
    if credentials is None:
        raise InvalidTokenError("Not authenticated")
    try:
        payload = decode_access_token(credentials.credentials, settings)
    except TokenDecodeError as exc:
        raise InvalidTokenError(str(exc)) from exc
    return payload.sub


CurrentUserIdDep = Annotated[UUID, Depends(get_current_user_id)]
