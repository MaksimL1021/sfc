"""Unit tests for the payment orchestration (fakes for DB and sibling services)."""

from datetime import date
from uuid import UUID, uuid4

import pytest
from app.core.config import Settings
from app.core.exceptions import (
    CourseNotFoundError,
    CourseNotPurchasableError,
    PaymentRefusedError,
)
from app.models.payment import Payment
from app.services.course_client import CourseNotFound
from app.services.payment import PaymentService
from app.services.tbank import MockProvider, make_token

from sfc_schemas.access import AccessGrantRequest, AccessGrantSchema
from sfc_schemas.course import CourseSchema, CourseStatus
from sfc_schemas.payment import PaymentCreate, PaymentKind, PaymentStatus

CLOSES_AT = date(2027, 6, 20)
TERMINAL = "TestTerminal"
PASSWORD = "secret"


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
        self.created: list[Payment] = []

    async def create(self, *, user_id, course_id, amount, kind, status=PaymentStatus.PENDING):  # type: ignore[no-untyped-def]
        payment = Payment(
            id=uuid4(),
            user_id=user_id,
            course_id=course_id,
            amount=amount,
            kind=kind,
            status=status,
        )
        self.created.append(payment)
        return payment

    async def get(self, payment_id: UUID) -> Payment | None:
        return next((p for p in self.created if p.id == payment_id), None)

    async def set_provider_id(self, payment: Payment, provider_payment_id: str) -> Payment:
        payment.provider_payment_id = provider_payment_id
        return payment

    async def mark_paid(self, payment: Payment) -> Payment:
        payment.status = PaymentStatus.PAID
        return payment

    async def mark_failed(self, payment: Payment) -> Payment:
        payment.status = PaymentStatus.FAILED
        return payment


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


class StubProvider:
    """Боевой провайдер, не ходящий в сеть: платить надо, ссылка есть."""

    async def start(self, *, payment_id, amount_rub, description, email):  # type: ignore[no-untyped-def]
        return f"bank-{payment_id}", f"https://securepay.tinkoff.ru/{payment_id}"


def _settings() -> Settings:
    return Settings(
        database_url="postgresql+asyncpg://x/y",
        secret_key="x",
        internal_token="x",
        tbank_terminal_key=TERMINAL,
        tbank_password=PASSWORD,
    )


def _service(
    course: CourseSchema | None, *, provider: object | None = None
) -> tuple[PaymentService, FakeAccessClient, FakePaymentRepo]:
    access = FakeAccessClient()
    repo = FakePaymentRepo()
    service = PaymentService(
        repo,  # type: ignore[arg-type]
        FakeCourseClient(course),
        access,
        provider or MockProvider(),  # type: ignore[arg-type]
        _settings(),
    )
    return service, access, repo


def _notification(
    payment: Payment, status: str = "CONFIRMED", **extra: object
) -> dict[str, object]:
    """Уведомление банка, подписанное тем же способом, что и настоящее."""
    payload: dict[str, object] = {
        "TerminalKey": TERMINAL,
        "OrderId": str(payment.id),
        "Success": status == "CONFIRMED",
        "Status": status,
        "PaymentId": "123",
        "Amount": payment.amount * 100,
        **extra,
    }
    payload["Token"] = make_token(payload, PASSWORD)
    return payload


# ── Старт платежа ────────────────────────────────────────────────────────────


async def test_full_purchase_charges_full_and_grants() -> None:
    """Без терминала работает заглушка: платёж сразу оплачен и доступ выдан."""
    service, access, repo = _service(_course())
    payment, pay_url = await service.start(
        uuid4(), None, PaymentCreate(course_id="ege-full-2027", kind=PaymentKind.FULL)
    )
    assert payment.amount == 50000
    assert pay_url is None
    assert payment.status is PaymentStatus.PAID
    assert repo.created and access.granted[0].kind is PaymentKind.FULL


async def test_installment_purchase_charges_monthly() -> None:
    service, access, _ = _service(_course())
    payment, _ = await service.start(
        uuid4(), None, PaymentCreate(course_id="ege-full-2027", kind=PaymentKind.INSTALLMENT)
    )
    assert payment.amount == 6000
    assert access.granted[0].kind is PaymentKind.INSTALLMENT


async def test_provider_purchase_waits_for_notification() -> None:
    """С боевым провайдером доступ по нажатию «купить» НЕ выдаётся: сначала деньги."""
    service, access, _ = _service(_course(), provider=StubProvider())
    payment, pay_url = await service.start(
        uuid4(), None, PaymentCreate(course_id="ege-full-2027", kind=PaymentKind.FULL)
    )
    assert pay_url is not None
    assert payment.status is PaymentStatus.PENDING
    assert payment.provider_payment_id == f"bank-{payment.id}"
    assert access.granted == []


async def test_installment_rejected_when_course_has_none() -> None:
    service, _, _ = _service(_course(installment=None))
    with pytest.raises(CourseNotPurchasableError):
        await service.start(
            uuid4(), None, PaymentCreate(course_id="ege-full-2027", kind=PaymentKind.INSTALLMENT)
        )


async def test_unknown_course_raises_not_found() -> None:
    service, _, _ = _service(None)
    with pytest.raises(CourseNotFoundError):
        await service.start(uuid4(), None, PaymentCreate(course_id="nope", kind=PaymentKind.FULL))


async def test_closed_course_not_purchasable() -> None:
    service, _, _ = _service(_course(status=CourseStatus.SOON))
    with pytest.raises(CourseNotPurchasableError):
        await service.start(
            uuid4(), None, PaymentCreate(course_id="ege-full-2027", kind=PaymentKind.FULL)
        )


# ── Уведомление банка ────────────────────────────────────────────────────────


async def test_notification_confirms_and_grants() -> None:
    service, access, _ = _service(_course(), provider=StubProvider())
    payment, _ = await service.start(
        uuid4(), None, PaymentCreate(course_id="ege-full-2027", kind=PaymentKind.FULL)
    )
    await service.handle_notification(_notification(payment))
    assert payment.status is PaymentStatus.PAID
    assert len(access.granted) == 1


async def test_repeated_notification_grants_once() -> None:
    """Банк повторяет уведомление, пока не получит OK; месяц доступа за платёж один."""
    service, access, _ = _service(_course(), provider=StubProvider())
    payment, _ = await service.start(
        uuid4(), None, PaymentCreate(course_id="ege-full-2027", kind=PaymentKind.INSTALLMENT)
    )
    await service.handle_notification(_notification(payment))
    await service.handle_notification(_notification(payment))
    assert len(access.granted) == 1


async def test_forged_notification_rejected() -> None:
    """Подпись не сошлась — доступа нет: иначе его выдавал бы любой POST на вебхук."""
    service, access, _ = _service(_course(), provider=StubProvider())
    payment, _ = await service.start(
        uuid4(), None, PaymentCreate(course_id="ege-full-2027", kind=PaymentKind.FULL)
    )
    forged = _notification(payment)
    forged["Token"] = "0" * 64
    with pytest.raises(PaymentRefusedError):
        await service.handle_notification(forged)
    assert payment.status is PaymentStatus.PENDING
    assert access.granted == []


async def test_rejected_notification_marks_failed() -> None:
    service, access, _ = _service(_course(), provider=StubProvider())
    payment, _ = await service.start(
        uuid4(), None, PaymentCreate(course_id="ege-full-2027", kind=PaymentKind.FULL)
    )
    await service.handle_notification(_notification(payment, status="REJECTED"))
    assert payment.status is PaymentStatus.FAILED
    assert access.granted == []


async def test_amount_mismatch_does_not_grant() -> None:
    """Сумма в уведомлении не сошлась с нашей — это не наш платёж."""
    service, access, _ = _service(_course(), provider=StubProvider())
    payment, _ = await service.start(
        uuid4(), None, PaymentCreate(course_id="ege-full-2027", kind=PaymentKind.FULL)
    )
    cheap = _notification(payment)
    cheap["Amount"] = 100
    cheap["Token"] = make_token(cheap, PASSWORD)
    await service.handle_notification(cheap)
    assert payment.status is PaymentStatus.FAILED
    assert access.granted == []


async def test_intermediate_status_keeps_payment_pending() -> None:
    """«AUTHORIZED» при одностадийной схеме ещё не оплата: ждём CONFIRMED."""
    service, access, _ = _service(_course(), provider=StubProvider())
    payment, _ = await service.start(
        uuid4(), None, PaymentCreate(course_id="ege-full-2027", kind=PaymentKind.FULL)
    )
    await service.handle_notification(_notification(payment, status="AUTHORIZED"))
    assert payment.status is PaymentStatus.PENDING
    assert access.granted == []


# ── Подпись ──────────────────────────────────────────────────────────────────


def test_token_sorts_keys_and_appends_password() -> None:
    """Значения склеиваются по алфавиту ключей, вместе с паролем терминала."""
    import hashlib

    payload = {"TerminalKey": "T", "Amount": 100, "OrderId": "7"}
    expected = hashlib.sha256(f"100{'7'}{PASSWORD}T".encode()).hexdigest()
    assert make_token(payload, PASSWORD) == expected


def test_token_ignores_nested_objects_and_itself() -> None:
    """Receipt и DATA в подпись не входят, иначе токен не сойдётся с банковским."""
    base = {"TerminalKey": "T", "Amount": 100, "OrderId": "7"}
    with_nested = {**base, "Receipt": {"Items": []}, "DATA": {"x": "y"}, "Token": "old"}
    assert make_token(with_nested, PASSWORD) == make_token(base, PASSWORD)


def test_token_writes_booleans_as_words() -> None:
    """У банка Success это «true»/«false», а не питоновское «True»."""
    import hashlib

    expected = hashlib.sha256(f"{PASSWORD}true".encode()).hexdigest()
    assert make_token({"Success": True}, PASSWORD) == expected
