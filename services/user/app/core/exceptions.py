"""HTTP error contract for the user service."""

from fastapi import HTTPException, status


class InvalidTokenError(HTTPException):
    """Raised when the access token is missing, malformed, expired or wrong type."""

    def __init__(self, detail: str = "Could not validate credentials") -> None:
        super().__init__(
            status.HTTP_401_UNAUTHORIZED,
            detail,
            headers={"WWW-Authenticate": "Bearer"},
        )


class UserNotFoundError(HTTPException):
    """Raised when the token's subject no longer maps to a user."""

    def __init__(self) -> None:
        super().__init__(status.HTTP_404_NOT_FOUND, "User not found")


class EmailAlreadyExistsError(HTTPException):
    """Raised when changing to an email that another account already uses."""

    def __init__(self) -> None:
        super().__init__(status.HTTP_409_CONFLICT, "User with this email already exists")


class SameEmailError(HTTPException):
    """Raised when the requested new email matches the current one."""

    def __init__(self) -> None:
        super().__init__(status.HTTP_400_BAD_REQUEST, "New email matches the current one")


class InvalidEmailChangeCodeError(HTTPException):
    """Raised when an email-change code is wrong, expired or already used."""

    def __init__(self) -> None:
        super().__init__(
            status.HTTP_400_BAD_REQUEST,
            "Confirmation code is invalid or has expired",
        )


class ForbiddenError(HTTPException):
    """Raised when the caller is authenticated but lacks the rights."""

    def __init__(self, detail: str = "Недостаточно прав") -> None:
        super().__init__(status.HTTP_403_FORBIDDEN, detail)


class TooManyAttemptsError(HTTPException):
    """Raised when a client spends its attempt budget on the email-change code."""

    def __init__(self, retry_after_seconds: int) -> None:
        super().__init__(
            status.HTTP_429_TOO_MANY_REQUESTS,
            "Too many attempts. Try again later.",
            headers={"Retry-After": str(retry_after_seconds)},
        )
