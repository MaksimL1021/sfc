"""SMTP email delivery, kept behind a Protocol so routes can be tested offline."""

from email.message import EmailMessage
from typing import Protocol

import aiosmtplib

from app.core.config import Settings
from app.services.templates import RenderedEmail


class EmailSender(Protocol):
    """Sends a rendered email to a single recipient."""

    async def send(self, *, to: str, email: RenderedEmail) -> None:
        """Deliver the message; raises on transport failure."""
        ...


class SmtpEmailSender:
    """Delivers mail through an SMTP relay (MailHog in dev, a real relay in prod)."""

    def __init__(self, settings: Settings) -> None:
        self._settings = settings

    async def send(self, *, to: str, email: RenderedEmail) -> None:
        message = EmailMessage()
        message["From"] = self._settings.smtp_from
        message["To"] = to
        message["Subject"] = email.subject
        message.set_content(email.text)
        message.add_alternative(email.html, subtype="html")

        await aiosmtplib.send(
            message,
            hostname=self._settings.smtp_host,
            port=self._settings.smtp_port,
            username=self._settings.smtp_username or None,
            password=self._settings.smtp_password or None,
            use_tls=self._settings.smtp_use_tls,
            start_tls=self._settings.smtp_start_tls or None,
        )
