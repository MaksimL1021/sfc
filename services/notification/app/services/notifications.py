"""Notification business logic: pick a template, render it, hand it to the sender."""

import logging

from app.core.config import Settings
from app.core.exceptions import EmailDeliveryError
from app.services.email import EmailSender
from app.services.templates import (
    RenderedEmail,
    render_password_reset_email,
    render_verification_email,
)
from sfc_schemas.notification import PasswordResetNotification, VerifyEmailNotification

# Каждая отправка пишется в лог. Без этого сервис молчит вообще обо всём, и когда
# ученик говорит «письмо не пришло», проверить нечего: не видно ни попытки, ни
# ошибки, ни адреса. Так и вышло с регистрацией 08.10.2026.
logger = logging.getLogger("notification")


class NotificationService:
    """Turns a typed notification request into a delivered email."""

    def __init__(self, sender: EmailSender, settings: Settings) -> None:
        self._sender = sender
        self._settings = settings

    async def send_verification_email(self, data: VerifyEmailNotification) -> None:
        """Render and deliver the email-verification message."""
        email = render_verification_email(
            full_name=data.full_name,
            code=data.code,
            product_name=self._settings.product_name,
            site_url=self._settings.site_url,
            ttl_minutes=self._settings.verification_ttl_minutes,
            purpose=data.purpose,
        )
        await self._deliver(data.email, email)

    async def send_password_reset_email(self, data: PasswordResetNotification) -> None:
        """Render and deliver the password-reset message."""
        email = render_password_reset_email(
            full_name=data.full_name,
            code=data.code,
            product_name=self._settings.product_name,
            site_url=self._settings.site_url,
            ttl_minutes=self._settings.reset_ttl_minutes,
        )
        await self._deliver(data.email, email)

    async def _deliver(self, to: str, email: RenderedEmail) -> None:
        try:
            await self._sender.send(to=to, email=email)
        except Exception as exc:  # noqa: BLE001 - map any transport failure to a 502
            logger.error("письмо «%s» НЕ отправлено на %s: %s", email.subject, to, exc)
            raise EmailDeliveryError() from exc
        logger.info("письмо «%s» отправлено на %s", email.subject, to)
