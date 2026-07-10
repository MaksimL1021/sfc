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

    # Redis holds short-lived, one-time email-verification tokens (token -> user id).
    redis_url: str = "redis://localhost:6379/0"
    # How long a verification link stays valid.
    verification_ttl_minutes: int = 60 * 24
    # Password-reset links are shorter-lived for security.
    reset_ttl_minutes: int = 60

    # Where the notification service lives (auth POSTs it the email to send).
    notification_url: str = "http://localhost:8002"
    # Public site origin used to build the absolute link that goes into the email.
    public_base_url: str = "http://localhost:8080"


@lru_cache
def get_settings() -> Settings:
    """Return a process-wide cached Settings instance."""
    return Settings()
