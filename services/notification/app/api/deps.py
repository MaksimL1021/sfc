"""FastAPI dependency wiring: settings, email sender and notification service."""

from typing import Annotated

from fastapi import Depends

from app.core.config import Settings, get_settings
from app.services.email import EmailSender, SmtpEmailSender
from app.services.notifications import NotificationService

SettingsDep = Annotated[Settings, Depends(get_settings)]


def get_email_sender(settings: SettingsDep) -> EmailSender:
    """SMTP email sender (overridable in tests)."""
    return SmtpEmailSender(settings)


EmailSenderDep = Annotated[EmailSender, Depends(get_email_sender)]


def get_notification_service(
    sender: EmailSenderDep, settings: SettingsDep
) -> NotificationService:
    """Assemble the notification service for the current request."""
    return NotificationService(sender, settings)


NotificationServiceDep = Annotated[NotificationService, Depends(get_notification_service)]
