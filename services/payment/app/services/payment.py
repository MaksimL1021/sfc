"""Payment service — creates purchases and grants access.

On launch this is a dev *mock*: a created payment is immediately ``paid`` and the
access service is asked to grant/extend access. The flow (validate → charge →
grant) is where a real provider would slot in later.
"""

from uuid import UUID

import httpx

from app.core.exceptions import (
    CourseNotFoundError,
    CourseNotPurchasableError,
    PaymentGatewayError,
)
from app.models.payment import Payment
from app.repositories.payment import PaymentRepository
from app.services.access_client import AccessClient
from app.services.course_client import CourseClient, CourseNotFound
from sfc_schemas.access import AccessGrantRequest
from sfc_schemas.course import CourseStatus
from sfc_schemas.payment import PaymentCreate, PaymentKind


class PaymentService:
    """Business layer: purchase a course, then grant its access."""

    def __init__(
        self, repo: PaymentRepository, courses: CourseClient, access: AccessClient
    ) -> None:
        self._repo = repo
        self._courses = courses
        self._access = access

    async def list_my_payments(self, user_id: UUID) -> list[Payment]:
        """Return the user's purchase history, newest first."""
        return list(await self._repo.list_for_user(user_id))

    async def purchase(self, user_id: UUID, data: PaymentCreate) -> Payment:
        """Validate, charge (mock), record the payment and grant access."""
        try:
            course = await self._courses.get_course(data.course_id)
        except CourseNotFound as exc:
            raise CourseNotFoundError() from exc
        except httpx.HTTPError as exc:
            raise PaymentGatewayError() from exc

        if course.status is not CourseStatus.OPEN:
            raise CourseNotPurchasableError("Course is not open for purchase")

        if data.kind is PaymentKind.INSTALLMENT and course.price_installment is None:
            raise CourseNotPurchasableError("This course has no monthly instalment")

        amount = (
            course.price_installment
            if data.kind is PaymentKind.INSTALLMENT and course.price_installment is not None
            else course.price_full
        )

        # Mock charge: the payment is created already ``paid``.
        payment = await self._repo.create(
            user_id=user_id, course_id=course.id, amount=amount, kind=data.kind
        )

        try:
            await self._access.grant(
                AccessGrantRequest(
                    user_id=user_id,
                    course_id=course.id,
                    kind=data.kind,
                    closes_at=course.closes_at,
                )
            )
        except httpx.HTTPError as exc:
            # The payment row rolls back with the request session (unit of work),
            # so a failed grant does not leave a paid-but-no-access purchase.
            raise PaymentGatewayError() from exc

        return payment
