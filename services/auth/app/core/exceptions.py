"""HTTP error contract for the auth service.

These HTTPException subclasses *are* the API's error vocabulary; routes and
services raise them directly so every failure maps to a stable status + message.
"""

from fastapi import HTTPException, status


class EmailAlreadyExistsError(HTTPException):
    """Raised when registering an email that is already taken."""

    def __init__(self) -> None:
        super().__init__(status.HTTP_409_CONFLICT, "User with this email already exists")


class InvalidCredentialsError(HTTPException):
    """Raised when email/password do not match a user."""

    def __init__(self) -> None:
        super().__init__(status.HTTP_401_UNAUTHORIZED, "Invalid email or password")


class InvalidTokenError(HTTPException):
    """Raised when a JWT is missing, malformed, expired or of the wrong type."""

    def __init__(self, detail: str = "Could not validate credentials") -> None:
        super().__init__(
            status.HTTP_401_UNAUTHORIZED,
            detail,
            headers={"WWW-Authenticate": "Bearer"},
        )


class InactiveUserError(HTTPException):
    """Raised when authentication succeeds but the account is disabled."""

    def __init__(self) -> None:
        super().__init__(status.HTTP_403_FORBIDDEN, "User account is inactive")


class EmailNotVerifiedError(HTTPException):
    """Raised on login when the account exists but its email is not confirmed."""

    def __init__(self) -> None:
        super().__init__(
            status.HTTP_403_FORBIDDEN,
            "Email address is not verified. Check your inbox for the confirmation code.",
        )


class InvalidVerificationCodeError(HTTPException):
    """Raised when an email-verification code is wrong, expired or already used."""

    def __init__(self) -> None:
        super().__init__(
            status.HTTP_400_BAD_REQUEST,
            "Verification code is invalid or has expired",
        )


class InvalidResetCodeError(HTTPException):
    """Raised when a password-reset code is wrong, expired or already used."""

    def __init__(self) -> None:
        super().__init__(
            status.HTTP_400_BAD_REQUEST,
            "Password reset code is invalid or has expired",
        )


class TooManyAttemptsError(HTTPException):
    """Raised when a client spends its attempt budget (login, codes, registration).

    The message is deliberately the same whatever the limit was keyed on: a
    different wording for a known and an unknown email would turn the limiter
    itself into a way to enumerate accounts.
    """

    def __init__(self, retry_after_seconds: int) -> None:
        super().__init__(
            status.HTTP_429_TOO_MANY_REQUESTS,
            "Too many attempts. Try again later.",
            headers={"Retry-After": str(retry_after_seconds)},
        )
