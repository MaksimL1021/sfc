"""Application settings loaded from environment / .env."""

from functools import lru_cache

from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    """Runtime configuration for the payment service."""

    model_config = SettingsConfigDict(env_file=".env", extra="ignore")

    # Shared infra database (the payment service owns the ``payments`` table).
    database_url: str
    # Same JWT secret as auth, so access tokens validate here without a network hop.
    secret_key: str
    jwt_algorithm: str = "HS256"

    root_path: str = ""

    # Sibling services the payment flow orchestrates.
    course_url: str = "http://localhost:8003"
    access_url: str = "http://localhost:8004"
    # Shared secret sent to the access service's internal grant endpoint.
    internal_token: str


@lru_cache
def get_settings() -> Settings:
    """Return a process-wide cached Settings instance."""
    return Settings()
