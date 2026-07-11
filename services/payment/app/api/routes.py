"""Payment HTTP endpoints. Routes stay thin — they only translate to/from schemas."""

from fastapi import APIRouter, status

from app.api.deps import CurrentUserIdDep, PaymentServiceDep
from sfc_schemas.common import ErrorResponse
from sfc_schemas.payment import PaymentCreate, PaymentSchema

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
    response_model=PaymentSchema,
    status_code=status.HTTP_201_CREATED,
    responses={
        status.HTTP_400_BAD_REQUEST: {"model": ErrorResponse},
        status.HTTP_404_NOT_FOUND: {"model": ErrorResponse},
        status.HTTP_502_BAD_GATEWAY: {"model": ErrorResponse},
    },
)
async def create_payment(
    data: PaymentCreate, user_id: CurrentUserIdDep, service: PaymentServiceDep
) -> PaymentSchema:
    """Buy (or renew) a course: records the payment and grants access."""
    payment = await service.purchase(user_id, data)
    return PaymentSchema.model_validate(payment)
