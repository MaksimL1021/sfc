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
    verify_url="http://localhost:8080/verify?token=abc123",
)

RESET_NOTIFICATION = PasswordResetNotification(
    email="ann@example.com",
    full_name="Ann",
    reset_url="http://localhost:8080/reset-password?token=abc123",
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


def test_render_verification_email_carries_url() -> None:
    rendered = render_verification_email(
        full_name="Ann", verify_url=NOTIFICATION.verify_url, product_name="SFC"
    )
    assert NOTIFICATION.verify_url in rendered.text
    assert NOTIFICATION.verify_url in rendered.html
    assert "SFC" in rendered.subject
    assert "Ann" in rendered.text


def test_render_escapes_html_in_name() -> None:
    rendered = render_verification_email(
        full_name="<script>", verify_url="http://x/y", product_name="SFC"
    )
    assert "<script>" not in rendered.html
    assert "&lt;script&gt;" in rendered.html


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


def test_render_password_reset_email_carries_url() -> None:
    rendered = render_password_reset_email(
        full_name="Ann", reset_url=RESET_NOTIFICATION.reset_url, product_name="SFC"
    )
    assert RESET_NOTIFICATION.reset_url in rendered.text
    assert RESET_NOTIFICATION.reset_url in rendered.html
    assert "пароля" in rendered.subject.lower()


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
