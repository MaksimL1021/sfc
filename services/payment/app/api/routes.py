"""Payment HTTP endpoints. Routes stay thin — they only translate to/from schemas."""

from uuid import UUID

from fastapi import APIRouter, Request, status
from fastapi.responses import PlainTextResponse

from app.api.deps import CurrentUserIdDep, PaymentServiceDep
from sfc_schemas.common import ErrorResponse
from sfc_schemas.payment import PaymentCreate, PaymentIntentSchema, PaymentSchema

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
    response_model=PaymentIntentSchema,
    status_code=status.HTTP_201_CREATED,
    responses={
        status.HTTP_400_BAD_REQUEST: {"model": ErrorResponse},
        status.HTTP_404_NOT_FOUND: {"model": ErrorResponse},
        status.HTTP_502_BAD_GATEWAY: {"model": ErrorResponse},
    },
)
async def create_payment(
    data: PaymentCreate, user_id: CurrentUserIdDep, service: PaymentServiceDep
) -> PaymentIntentSchema:
    """Start an SBP purchase: registers a pending payment and returns its QR to pay."""
    payment, qr = await service.purchase(user_id, data)
    return PaymentIntentSchema(
        id=payment.id,
        course_id=payment.course_id,
        amount=payment.amount,
        kind=payment.kind,
        status=payment.status,
        created_at=payment.created_at,
        qr_svg=qr.svg,
        payment_url=qr.payload,
    )


@router.get(
    "/{payment_id}",
    response_model=PaymentSchema,
    responses={
        status.HTTP_404_NOT_FOUND: {"model": ErrorResponse},
        status.HTTP_502_BAD_GATEWAY: {"model": ErrorResponse},
    },
)
async def read_payment(
    payment_id: UUID, user_id: CurrentUserIdDep, service: PaymentServiceDep
) -> PaymentSchema:
    """Poll one of the caller's payments; confirms it on the fly if the acquirer settled it."""
    payment = await service.get_payment(user_id, payment_id)
    return PaymentSchema.model_validate(payment)


@router.post("/notifications", include_in_schema=False)
async def acquirer_notification(request: Request, service: PaymentServiceDep) -> PlainTextResponse:
    """Acquirer webhook (public; authorized by its own Token). Replies with ``OK``."""
    params: dict[str, object] = await request.json()
    await service.handle_notification(params)
    return PlainTextResponse("OK")
