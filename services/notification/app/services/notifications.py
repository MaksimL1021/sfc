"""Notification business logic: pick a template, render it, hand it to the sender."""

from app.core.config import Settings
from app.core.exceptions import EmailDeliveryError
from app.services.email import EmailSender
from app.services.templates import render_verification_email
from sfc_schemas.notification import VerifyEmailNotification


class NotificationService:
    """Turns a typed notification request into a delivered email."""

    def __init__(self, sender: EmailSender, settings: Settings) -> None:
        self._sender = sender
        self._settings = settings

    async def send_verification_email(self, data: VerifyEmailNotification) -> None:
        """Render and deliver the email-verification message."""
        email = render_verification_email(
            full_name=data.full_name,
            verify_url=data.verify_url,
            product_name=self._settings.product_name,
        )
        try:
            await self._sender.send(to=data.email, email=email)
        except Exception as exc:  # noqa: BLE001 - map any transport failure to a 502
            raise EmailDeliveryError() from exc
