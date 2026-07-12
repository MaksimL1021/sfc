"""Unit tests for the payment orchestration (fakes for DB and sibling services)."""

import hashlib
from datetime import date
from uuid import UUID, uuid4

import pytest
from app.core.exceptions import (
    CourseNotFoundError,
    CourseNotPurchasableError,
    InvalidNotificationError,
)
from app.models.payment import Payment
from app.services.course_client import CourseNotFound
from app.services.payment import PaymentService
from app.services.tbank_client import InitResult, QrResult, compute_token

from sfc_schemas.access import AccessGrantRequest, AccessGrantSchema
from sfc_schemas.course import CourseSchema, CourseStatus
from sfc_schemas.payment import PaymentCreate, PaymentKind, PaymentStatus

CLOSES_AT = date(2027, 6, 20)


def _course(
    status: CourseStatus = CourseStatus.OPEN, installment: int | None = 6000
) -> CourseSchema:
    return CourseSchema(
        id="ege-full-2027",
        title="Test",
        price_full=50000,
        price_installment=installment,
        status=status,
        closes_at=CLOSES_AT,
    )


class FakePaymentRepo:
    def __init__(self) -> None:
        self.store: dict[UUID, Payment] = {}

    async def create(self, *, user_id, course_id, amount, kind):  # type: ignore[no-untyped-def]
        payment = Payment(
            id=uuid4(),
            user_id=user_id,
            course_id=course_id,
            amount=amount,
            kind=kind,
            status=PaymentStatus.PENDING,
        )
        self.store[payment.id] = payment
        return payment

    async def set_provider_payment_id(self, payment: Payment, provider_payment_id: str) -> None:
        payment.provider_payment_id = provider_payment_id

    async def get(self, payment_id: UUID) -> Payment | None:
        return self.store.get(payment_id)

    async def get_for_user(self, payment_id: UUID, user_id: UUID) -> Payment | None:
        payment = self.store.get(payment_id)
        return payment if payment is not None and payment.user_id == user_id else None

    async def mark_paid_if_pending(self, payment_id: UUID) -> bool:
        payment = self.store[payment_id]
        if payment.status is PaymentStatus.PENDING:
            payment.status = PaymentStatus.PAID
            return True
        return False

    async def refresh(self, payment: Payment) -> None:
        pass

    async def mark_failed(self, payment: Payment) -> None:
        if payment.status is PaymentStatus.PENDING:
            payment.status = PaymentStatus.FAILED


class FakeCourseClient:
    def __init__(self, course: CourseSchema | None) -> None:
        self._course = course

    async def get_course(self, course_id: str) -> CourseSchema:
        if self._course is None:
            raise CourseNotFound(course_id)
        return self._course


class FakeAccessClient:
    def __init__(self) -> None:
        self.granted: list[AccessGrantRequest] = []

    async def grant(self, request: AccessGrantRequest) -> AccessGrantSchema:
        self.granted.append(request)
        return AccessGrantSchema(course_id=request.course_id, access_until=request.closes_at)


class FakeTBankClient:
    def __init__(self, state: str = "CONFIRMED", notification_ok: bool = True) -> None:
        self.state = state
        self.notification_ok = notification_ok

    async def init(self, *, order_id, amount_kopecks, description) -> InitResult:  # type: ignore[no-untyped-def]
        return InitResult(provider_payment_id="tb-123", payment_url="https://form")

    async def get_qr(self, provider_payment_id: str) -> QrResult:
        return QrResult(svg="<svg/>", payload="https://qr.nspk.ru/x")

    async def get_state(self, provider_payment_id: str) -> str:
        return self.state

    def verify_notification(self, params: dict[str, object]) -> bool:
        return self.notification_ok


def _service(
    course: CourseSchema | None,
    tbank: FakeTBankClient | None = None,
) -> tuple[PaymentService, FakeAccessClient, FakePaymentRepo]:
    access = FakeAccessClient()
    repo = FakePaymentRepo()
    service = PaymentService(
        repo,  # type: ignore[arg-type]
        FakeCourseClient(course),  # type: ignore[arg-type]
        access,  # type: ignore[arg-type]
        tbank or FakeTBankClient(),  # type: ignore[arg-type]
    )
    return service, access, repo


# --- purchase: registers a pending payment + QR, never grants access here ---


async def test_full_purchase_is_pending_with_qr_and_no_grant() -> None:
    service, access, repo = _service(_course())
    payment, qr = await service.purchase(
        uuid4(), PaymentCreate(course_id="ege-full-2027", kind=PaymentKind.FULL)
    )
    assert payment.amount == 50000
    assert payment.status is PaymentStatus.PENDING
    assert payment.provider_payment_id == "tb-123"
    assert qr.svg == "<svg/>"
    assert access.granted == []  # access is granted only after confirmation


async def test_installment_purchase_charges_monthly() -> None:
    service, _, _ = _service(_course())
    payment, _ = await service.purchase(
        uuid4(), PaymentCreate(course_id="ege-full-2027", kind=PaymentKind.INSTALLMENT)
    )
    assert payment.amount == 6000


async def test_installment_rejected_when_course_has_none() -> None:
    service, _, _ = _service(_course(installment=None))
    with pytest.raises(CourseNotPurchasableError):
        await service.purchase(
            uuid4(), PaymentCreate(course_id="ege-full-2027", kind=PaymentKind.INSTALLMENT)
        )


async def test_unknown_course_raises_not_found() -> None:
    service, _, _ = _service(None)
    with pytest.raises(CourseNotFoundError):
        await service.purchase(uuid4(), PaymentCreate(course_id="nope", kind=PaymentKind.FULL))


async def test_soon_course_not_purchasable() -> None:
    service, _, _ = _service(_course(status=CourseStatus.SOON))
    with pytest.raises(CourseNotPurchasableError):
        await service.purchase(
            uuid4(), PaymentCreate(course_id="ege-full-2027", kind=PaymentKind.FULL)
        )


# --- confirmation: webhook + poll, granted exactly once (idempotent) ---


async def test_notification_confirms_and_grants_once() -> None:
    service, access, repo = _service(_course())
    user = uuid4()
    payment, _ = await service.purchase(
        user, PaymentCreate(course_id="ege-full-2027", kind=PaymentKind.INSTALLMENT)
    )
    params = {"OrderId": str(payment.id), "Status": "CONFIRMED", "Success": True}

    await service.handle_notification(params)
    await service.handle_notification(params)  # retry / race — must not grant twice

    assert payment.status is PaymentStatus.PAID
    assert len(access.granted) == 1  # instalment never double-extended


async def test_invalid_notification_signature_rejected() -> None:
    service, _, _ = _service(_course(), FakeTBankClient(notification_ok=False))
    with pytest.raises(InvalidNotificationError):
        await service.handle_notification({"OrderId": str(uuid4()), "Status": "CONFIRMED"})


async def test_poll_confirms_pending_payment() -> None:
    service, access, _ = _service(_course(), FakeTBankClient(state="CONFIRMED"))
    user = uuid4()
    payment, _ = await service.purchase(
        user, PaymentCreate(course_id="ege-full-2027", kind=PaymentKind.FULL)
    )

    polled = await service.get_payment(user, payment.id)

    assert polled.status is PaymentStatus.PAID
    assert len(access.granted) == 1


async def test_poll_marks_failed_on_terminal_state() -> None:
    service, access, _ = _service(_course(), FakeTBankClient(state="REJECTED"))
    user = uuid4()
    payment, _ = await service.purchase(
        user, PaymentCreate(course_id="ege-full-2027", kind=PaymentKind.FULL)
    )

    polled = await service.get_payment(user, payment.id)

    assert polled.status is PaymentStatus.FAILED
    assert access.granted == []


# --- signature helper ---


def test_compute_token_sorts_stringifies_bool_and_drops_token() -> None:
    params = {
        "TerminalKey": "T",
        "OrderId": "o1",
        "Status": "CONFIRMED",
        "Success": True,
        "Token": "ignored",
    }
    # sorted keys: OrderId, Password, Status, Success, TerminalKey
    expected = hashlib.sha256(b"o1pwCONFIRMEDtrueT").hexdigest()
    assert compute_token(params, "pw") == expected
