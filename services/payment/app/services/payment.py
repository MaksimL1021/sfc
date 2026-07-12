"""Payment service — creates SBP purchases and grants access once they settle.

SBP is asynchronous: ``purchase`` registers a *pending* payment with the acquirer
(T-Bank) and hands back a QR; the payment is confirmed later, out of band, by the
acquirer's webhook (:meth:`handle_notification`) or a status poll (:meth:`get_payment`).
Both funnel through :meth:`_confirm_and_grant`, whose atomic pending→paid flip is the
dedup guard so access is granted exactly once (a double instalment would over-extend).
"""

from uuid import UUID

import httpx

from app.core.exceptions import (
    CourseNotFoundError,
    CourseNotPurchasableError,
    InvalidNotificationError,
    PaymentGatewayError,
    PaymentNotFoundError,
)
from app.models.payment import Payment
from app.repositories.payment import PaymentRepository
from app.services.access_client import AccessClient
from app.services.course_client import CourseClient, CourseNotFound
from app.services.tbank_client import QrResult, TBankClient, TBankError, is_failed, is_paid
from sfc_schemas.access import AccessGrantRequest
from sfc_schemas.course import CourseStatus
from sfc_schemas.payment import PaymentCreate, PaymentKind, PaymentStatus


class PaymentService:
    """Business layer: register an SBP purchase, then grant access when it settles."""

    def __init__(
        self,
        repo: PaymentRepository,
        courses: CourseClient,
        access: AccessClient,
        tbank: TBankClient,
    ) -> None:
        self._repo = repo
        self._courses = courses
        self._access = access
        self._tbank = tbank

    async def list_my_payments(self, user_id: UUID) -> list[Payment]:
        """Return the user's purchase history, newest first."""
        return list(await self._repo.list_for_user(user_id))

    async def purchase(self, user_id: UUID, data: PaymentCreate) -> tuple[Payment, QrResult]:
        """Validate, register a pending SBP payment with the acquirer, return its QR.

        No access is granted here — that happens only once the payment is confirmed.
        """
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

        payment = await self._repo.create(
            user_id=user_id, course_id=course.id, amount=amount, kind=data.kind
        )

        try:
            init = await self._tbank.init(
                order_id=str(payment.id),
                amount_kopecks=amount * 100,
                description=course.title,
            )
            await self._repo.set_provider_payment_id(payment, init.provider_payment_id)
            qr = await self._tbank.get_qr(init.provider_payment_id)
        except TBankError as exc:
            # The pending row rolls back with the request session (unit of work).
            raise PaymentGatewayError() from exc

        return payment, qr

    async def get_payment(self, user_id: UUID, payment_id: UUID) -> Payment:
        """Return the caller's payment, confirming it on the fly (status-poll fallback)."""
        payment = await self._repo.get_for_user(payment_id, user_id)
        if payment is None:
            raise PaymentNotFoundError()
        if payment.status is PaymentStatus.PENDING and payment.provider_payment_id is not None:
            try:
                state = await self._tbank.get_state(payment.provider_payment_id)
            except TBankError as exc:
                raise PaymentGatewayError() from exc
            if is_paid(state):
                await self._confirm_and_grant(payment)
                await self._repo.refresh(payment)
            elif is_failed(state):
                await self._repo.mark_failed(payment)
        return payment

    async def handle_notification(self, params: dict[str, object]) -> None:
        """Confirm/fail a payment from an acquirer webhook (verified by its Token)."""
        if not self._tbank.verify_notification(params):
            raise InvalidNotificationError()
        order_id = params.get("OrderId")
        status = params.get("Status")
        if not isinstance(order_id, str) or not isinstance(status, str):
            raise InvalidNotificationError()
        try:
            payment_id = UUID(order_id)
        except ValueError as exc:
            raise InvalidNotificationError() from exc

        payment = await self._repo.get(payment_id)
        if payment is None:
            return  # unknown order — nothing to do, ack so the acquirer stops retrying
        if is_paid(status):
            await self._confirm_and_grant(payment)
        elif is_failed(status):
            await self._repo.mark_failed(payment)

    async def _confirm_and_grant(self, payment: Payment) -> None:
        """Flip pending→paid once and grant access; a no-op if already processed."""
        first = await self._repo.mark_paid_if_pending(payment.id)
        if not first:
            return  # another webhook/poll already confirmed this payment
        try:
            course = await self._courses.get_course(payment.course_id)
            await self._access.grant(
                AccessGrantRequest(
                    user_id=payment.user_id,
                    course_id=payment.course_id,
                    kind=payment.kind,
                    closes_at=course.closes_at,
                )
            )
        except (CourseNotFound, httpx.HTTPError) as exc:
            # Roll the pending→paid flip back with the request session so the webhook
            # returns non-OK / the poll errors, and the confirmation is retried.
            raise PaymentGatewayError() from exc
