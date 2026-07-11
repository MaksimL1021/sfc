"""HTTP error contract for the payment service."""

from fastapi import HTTPException, status


class InvalidTokenError(HTTPException):
    """Raised when a JWT is missing, malformed, expired or of the wrong type."""

    def __init__(self, detail: str = "Could not validate credentials") -> None:
        super().__init__(
            status.HTTP_401_UNAUTHORIZED,
            detail,
            headers={"WWW-Authenticate": "Bearer"},
        )


class CourseNotFoundError(HTTPException):
    """Raised when buying a course id that the catalogue does not know."""

    def __init__(self) -> None:
        super().__init__(status.HTTP_404_NOT_FOUND, "Course not found")


class CourseNotPurchasableError(HTTPException):
    """Raised when the course is not open, or the payment kind is not offered."""

    def __init__(self, detail: str = "Course is not available for this purchase") -> None:
        super().__init__(status.HTTP_400_BAD_REQUEST, detail)


class PaymentGatewayError(HTTPException):
    """Raised when a downstream service (course/access) is unreachable."""

    def __init__(self) -> None:
        super().__init__(status.HTTP_502_BAD_GATEWAY, "Payment could not be completed")
