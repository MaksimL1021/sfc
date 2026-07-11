"""Unit tests for the payment orchestration (fakes for DB and sibling services)."""

from datetime import date
from uuid import uuid4

import pytest
from app.core.exceptions import CourseNotFoundError, CourseNotPurchasableError
from app.models.payment import Payment
from app.services.course_client import CourseNotFound
from app.services.payment import PaymentService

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
        self.created: list[Payment] = []

    async def create(self, *, user_id, course_id, amount, kind, status=PaymentStatus.PAID):  # type: ignore[no-untyped-def]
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


def _service(
    course: CourseSchema | None,
) -> tuple[PaymentService, FakeAccessClient, FakePaymentRepo]:
    access = FakeAccessClient()
    repo = FakePaymentRepo()
    service = PaymentService(repo, FakeCourseClient(course), access)  # type: ignore[arg-type]
    return service, access, repo


async def test_full_purchase_charges_full_and_grants() -> None:
    service, access, repo = _service(_course())
    payment = await service.purchase(
        uuid4(), PaymentCreate(course_id="ege-full-2027", kind=PaymentKind.FULL)
    )
    assert payment.amount == 50000
    assert repo.created and access.granted[0].kind is PaymentKind.FULL


async def test_installment_purchase_charges_monthly() -> None:
    service, access, _ = _service(_course())
    payment = await service.purchase(
        uuid4(), PaymentCreate(course_id="ege-full-2027", kind=PaymentKind.INSTALLMENT)
    )
    assert payment.amount == 6000
    assert access.granted[0].kind is PaymentKind.INSTALLMENT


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


async def test_closed_course_not_purchasable() -> None:
    service, _, _ = _service(_course(status=CourseStatus.SOON))
    with pytest.raises(CourseNotPurchasableError):
        await service.purchase(
            uuid4(), PaymentCreate(course_id="ege-full-2027", kind=PaymentKind.FULL)
        )
