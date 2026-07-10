"""HTTP error contract for the notification service."""

from fastapi import HTTPException, status


class EmailDeliveryError(HTTPException):
    """Raised when the SMTP relay could not accept the message."""

    def __init__(self) -> None:
        super().__init__(
            status.HTTP_502_BAD_GATEWAY,
            "Failed to deliver the email",
        )
