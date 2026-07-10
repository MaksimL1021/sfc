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


class InvalidEmailChangeTokenError(HTTPException):
    """Raised when an email-change token is unknown, expired or already used."""

    def __init__(self) -> None:
        super().__init__(
            status.HTTP_400_BAD_REQUEST,
            "Confirmation link is invalid or has expired",
        )
