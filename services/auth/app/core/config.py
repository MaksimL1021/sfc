"""Application settings loaded from environment / .env."""

from functools import lru_cache

from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    """Runtime configuration for the auth service."""

    model_config = SettingsConfigDict(env_file=".env", extra="ignore")

    database_url: str
    secret_key: str
    jwt_algorithm: str = "HS256"
    jwt_access_expire_minutes: int = 60
    jwt_refresh_expire_minutes: int = 43_200
    # Path prefix the service is mounted under behind the reverse proxy (e.g. "/api").
    # Lets FastAPI generate correct docs/openapi URLs. Empty when served at root.
    root_path: str = ""

    # Redis holds short-lived, one-time confirmation codes (user id -> 6-digit code).
    redis_url: str = "redis://localhost:6379/0"
    # How long a registration verification code stays valid.
    verification_ttl_minutes: int = 30
    # Password-reset codes are shorter-lived for security.
    reset_ttl_minutes: int = 15

    # Where the notification service lives (auth POSTs it the email to send).
    notification_url: str = "http://localhost:8002"


@lru_cache
def get_settings() -> Settings:
    """Return a process-wide cached Settings instance."""
    return Settings()
