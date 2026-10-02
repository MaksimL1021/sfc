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
from app.services.tbank import MockProvider, PaymentProvider, TBankProvider
from app.services.user_client import HttpUserClient, UserClient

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


def get_user_client(settings: SettingsDep) -> UserClient:
    """User-service client (overridable in tests)."""
    return HttpUserClient(settings)


def get_provider(settings: SettingsDep) -> PaymentProvider:
    """Платёжный провайдер. Терминал не настроен — работает dev-заглушка, иначе
    локальный стек требовал бы боевых ключей Т-Банка."""
    if not settings.provider_configured:
        return MockProvider()
    return TBankProvider(
        api_url=settings.tbank_api_url,
        terminal_key=settings.tbank_terminal_key,
        password=settings.tbank_password,
        site_url=settings.site_url,
        taxation=settings.tbank_taxation,
        vat=settings.tbank_vat,
    )


CourseClientDep = Annotated[CourseClient, Depends(get_course_client)]
AccessClientDep = Annotated[AccessClient, Depends(get_access_client)]
UserClientDep = Annotated[UserClient, Depends(get_user_client)]
ProviderDep = Annotated[PaymentProvider, Depends(get_provider)]


def get_payment_service(
    session: SessionDep,
    courses: CourseClientDep,
    access: AccessClientDep,
    provider: ProviderDep,
    settings: SettingsDep,
) -> PaymentService:
    """Assemble the payment service for the current request."""
    return PaymentService(PaymentRepository(session), courses, access, provider, settings)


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


async def get_buyer_email(
    credentials: BearerDep, settings: SettingsDep, users: UserClientDep
) -> str | None:
    """Почта покупателя для чека по 54-ФЗ.

    Спрашиваем её, только когда чеки включены: иначе это лишний поход по сети на
    каждой покупке. В токене почты нет (там id и роль), поэтому берём из профиля,
    пробрасывая токен самого покупателя.
    """
    if not settings.tbank_taxation or credentials is None:
        return None
    return await users.get_email(credentials.credentials)


BuyerEmailDep = Annotated[str | None, Depends(get_buyer_email)]
