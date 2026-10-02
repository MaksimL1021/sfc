"""Payment HTTP endpoints. Routes stay thin — they only translate to/from schemas."""

from typing import Any
from uuid import UUID

from fastapi import APIRouter, Request, status
from fastapi.responses import PlainTextResponse

from app.api.deps import BuyerEmailDep, CurrentUserIdDep, PaymentServiceDep
from sfc_schemas.common import ErrorResponse
from sfc_schemas.payment import PaymentCreate, PaymentSchema, PaymentStart

router = APIRouter(prefix="/payments", tags=["payments"])


@router.get("/me", response_model=list[PaymentSchema])
async def read_my_payments(
    user_id: CurrentUserIdDep, service: PaymentServiceDep
) -> list[PaymentSchema]:
    """Return the current user's purchase history."""
    payments = await service.list_my_payments(user_id)
    return [PaymentSchema.model_validate(payment) for payment in payments]


@router.post(
    "",
    response_model=PaymentStart,
    status_code=status.HTTP_201_CREATED,
    responses={
        status.HTTP_400_BAD_REQUEST: {"model": ErrorResponse},
        status.HTTP_404_NOT_FOUND: {"model": ErrorResponse},
        status.HTTP_502_BAD_GATEWAY: {"model": ErrorResponse},
    },
)
async def create_payment(
    data: PaymentCreate,
    user_id: CurrentUserIdDep,
    email: BuyerEmailDep,
    service: PaymentServiceDep,
) -> PaymentStart:
    """Завести платёж: записываем его как `pending` и отдаём ссылку на оплату.

    Доступ здесь НЕ выдаётся — только после уведомления банка. Исключение:
    dev-заглушка без терминала, она отвечает без ссылки и доступ выдаёт сразу.
    """
    payment, payment_url = await service.start(user_id, email, data)
    return PaymentStart(payment=PaymentSchema.model_validate(payment), payment_url=payment_url)


@router.get(
    "/{payment_id}",
    response_model=PaymentSchema,
    responses={status.HTTP_404_NOT_FOUND: {"model": ErrorResponse}},
)
async def read_payment(
    payment_id: UUID, user_id: CurrentUserIdDep, service: PaymentServiceDep
) -> PaymentSchema:
    """Статус одного платежа: по нему экран возврата ждёт, пока придёт уведомление."""
    payment = await service.get_my_payment(user_id, payment_id)
    return PaymentSchema.model_validate(payment)


@router.post("/notify", include_in_schema=False)
async def payment_notification(request: Request, service: PaymentServiceDep) -> PlainTextResponse:
    """Уведомление банка об операции — единственный источник правды про оплату.

    Запрос приходит из интернета без нашего токена, поэтому подлинность
    проверяется подписью внутри (`Token`), а не заголовком авторизации.

    Банк ждёт в ответе ровно «OK» и повторяет уведомление, пока его не получит.
    Поэтому любое наше «не смогли» (упавший сервис курсов, недоступный access)
    отдаётся ошибкой — это и есть просьба повторить.
    """
    payload: dict[str, Any] = await request.json()
    await service.handle_notification(payload)
    return PlainTextResponse("OK")
