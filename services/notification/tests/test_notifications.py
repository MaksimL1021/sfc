"""Tests for template rendering, the notification service and the HTTP route."""

import pytest
from app.api.deps import get_email_sender
from app.core.config import Settings
from app.core.exceptions import EmailDeliveryError
from app.main import app
from app.services.email import EmailSender
from app.services.notifications import NotificationService
from app.services.templates import (
    RenderedEmail,
    render_password_reset_email,
    render_verification_email,
)
from httpx import ASGITransport, AsyncClient

from sfc_schemas.notification import PasswordResetNotification, VerifyEmailNotification

NOTIFICATION = VerifyEmailNotification(
    email="ann@example.com",
    full_name="Ann",
    code="123456",
)

RESET_NOTIFICATION = PasswordResetNotification(
    email="ann@example.com",
    full_name="Ann",
    code="654321",
)


class RecordingSender:
    """EmailSender that records what it was asked to send instead of sending."""

    def __init__(self) -> None:
        self.sent: list[tuple[str, RenderedEmail]] = []

    async def send(self, *, to: str, email: RenderedEmail) -> None:
        self.sent.append((to, email))


class FailingSender:
    """EmailSender whose transport always fails."""

    async def send(self, *, to: str, email: RenderedEmail) -> None:
        raise ConnectionError("smtp down")


BRAND = "Информатика · ЕГЭ"
SITE = "https://example.ru"


def test_render_verification_email_carries_code() -> None:
    rendered = render_verification_email(
        full_name="Ann", code=NOTIFICATION.code, ttl_minutes=30, product_name=BRAND, site_url=SITE
    )
    assert NOTIFICATION.code in rendered.text
    assert NOTIFICATION.code in rendered.html
    assert rendered.subject == "Подтвердите почту"
    assert "Ann" in rendered.text
    assert "30 минут" in rendered.html
    assert "регистрации" in rendered.text
    assert 'href="https://example.ru"' in rendered.html


def test_render_change_email_wording() -> None:
    rendered = render_verification_email(
        full_name="Ann",
        code="123456",
        ttl_minutes=30,
        purpose="change_email",
        product_name=BRAND,
        site_url=SITE,
    )
    assert "новый адрес" in rendered.text
    assert "регистрации" not in rendered.text


def test_render_escapes_html_in_name() -> None:
    rendered = render_verification_email(
        full_name="<script>", code="123456", ttl_minutes=30, product_name=BRAND, site_url=SITE
    )
    assert "<script>" not in rendered.html
    assert "&lt;script&gt;" in rendered.html


def test_copy_has_no_long_dash() -> None:
    for rendered in (
        render_verification_email(
            full_name="Ann", code="123456", ttl_minutes=30, product_name=BRAND, site_url=SITE
        ),
        render_verification_email(
            full_name="Ann",
            code="123456",
            ttl_minutes=30,
            purpose="change_email",
            product_name=BRAND,
            site_url=SITE,
        ),
        render_password_reset_email(
            full_name="Ann", code="123456", ttl_minutes=15, product_name=BRAND, site_url=SITE
        ),
    ):
        assert "\u2014" not in rendered.subject + rendered.text + rendered.html


async def test_service_delivers_to_sender(settings: Settings) -> None:
    sender: EmailSender = RecordingSender()
    service = NotificationService(sender, settings)
    await service.send_verification_email(NOTIFICATION)
    assert isinstance(sender, RecordingSender)
    assert sender.sent[0][0] == NOTIFICATION.email


async def test_service_maps_transport_failure(settings: Settings) -> None:
    service = NotificationService(FailingSender(), settings)
    with pytest.raises(EmailDeliveryError):
        await service.send_verification_email(NOTIFICATION)


def test_render_password_reset_email_carries_code() -> None:
    rendered = render_password_reset_email(
        full_name="Ann",
        code=RESET_NOTIFICATION.code,
        ttl_minutes=15,
        product_name=BRAND,
        site_url=SITE,
    )
    assert RESET_NOTIFICATION.code in rendered.text
    assert RESET_NOTIFICATION.code in rendered.html
    assert rendered.subject == "Сброс пароля"
    assert "15 минут" in rendered.html


async def test_service_delivers_reset(settings: Settings) -> None:
    sender = RecordingSender()
    service = NotificationService(sender, settings)
    await service.send_password_reset_email(RESET_NOTIFICATION)
    assert sender.sent[0][0] == RESET_NOTIFICATION.email


async def test_verify_email_route_returns_202() -> None:
    sender = RecordingSender()
    app.dependency_overrides[get_email_sender] = lambda: sender
    transport = ASGITransport(app=app)
    try:
        async with AsyncClient(transport=transport, base_url="http://test") as http:
            response = await http.post(
                "/notifications/verify-email", json=NOTIFICATION.model_dump()
            )
    finally:
        app.dependency_overrides.clear()
    assert response.status_code == 202, response.text
    assert sender.sent[0][0] == NOTIFICATION.email


async def test_reset_password_route_returns_202() -> None:
    sender = RecordingSender()
    app.dependency_overrides[get_email_sender] = lambda: sender
    transport = ASGITransport(app=app)
    try:
        async with AsyncClient(transport=transport, base_url="http://test") as http:
            response = await http.post(
                "/notifications/reset-password", json=RESET_NOTIFICATION.model_dump()
            )
    finally:
        app.dependency_overrides.clear()
    assert response.status_code == 202, response.text
    assert sender.sent[0][0] == RESET_NOTIFICATION.email
