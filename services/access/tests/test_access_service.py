"""Unit tests for the access service grant logic (no DB — a fake repo stands in)."""

from datetime import date
from uuid import uuid4

from app.core.dates import add_month
from app.models.access_grant import AccessGrant
from app.services.access import AccessService

from sfc_schemas.access import AccessGrantRequest
from sfc_schemas.payment import PaymentKind

CLOSES_AT = date(2027, 6, 20)


class FakeRepo:
    """In-memory stand-in for AccessGrantRepository."""

    def __init__(self) -> None:
        self._grants: dict[tuple, AccessGrant] = {}

    async def get(self, user_id, course_id):  # type: ignore[no-untyped-def]
        return self._grants.get((user_id, course_id))

    async def upsert(self, user_id, course_id, access_until):  # type: ignore[no-untyped-def]
        grant = AccessGrant(user_id=user_id, course_id=course_id, access_until=access_until)
        self._grants[(user_id, course_id)] = grant
        return grant


def _req(kind: PaymentKind) -> AccessGrantRequest:
    return AccessGrantRequest(
        user_id=uuid4(), course_id="ege-full-2027", kind=kind, closes_at=CLOSES_AT
    )


async def test_full_grants_until_close_date() -> None:
    service = AccessService(FakeRepo())  # type: ignore[arg-type]
    grant = await service.grant(_req(PaymentKind.FULL))
    assert grant.access_until == CLOSES_AT


async def test_installment_first_month_from_today() -> None:
    service = AccessService(FakeRepo())  # type: ignore[arg-type]
    today = date(2026, 9, 15)
    grant = await service.grant(_req(PaymentKind.INSTALLMENT), today=today)
    assert grant.access_until == add_month(today)


async def test_installment_extends_from_existing_expiry() -> None:
    repo = FakeRepo()
    service = AccessService(repo)  # type: ignore[arg-type]
    req = _req(PaymentKind.INSTALLMENT)
    today = date(2026, 9, 15)
    first = await service.grant(req, today=today)
    # A second installment while still active extends from the current expiry.
    second = await service.grant(req, today=today)
    assert second.access_until == add_month(first.access_until)


async def test_installment_capped_at_close_date() -> None:
    service = AccessService(FakeRepo())  # type: ignore[arg-type]
    req = _req(PaymentKind.INSTALLMENT)
    # A month from today would overshoot the close date → clamp to it.
    today = date(2027, 6, 10)
    grant = await service.grant(req, today=today)
    assert grant.access_until == CLOSES_AT


def test_add_month_clamps_day() -> None:
    assert add_month(date(2026, 1, 31)) == date(2026, 2, 28)
    assert add_month(date(2026, 12, 15)) == date(2027, 1, 15)
