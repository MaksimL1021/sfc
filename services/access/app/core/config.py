"""Application settings loaded from environment / .env."""

from functools import lru_cache

from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    """Runtime configuration for the access service."""

    model_config = SettingsConfigDict(env_file=".env", extra="ignore")

    # Shared infra database (the access service owns the ``access_grants`` table).
    database_url: str
    # Same JWT secret as auth, so access tokens validate here without a network hop.
    secret_key: str
    jwt_algorithm: str = "HS256"

    root_path: str = ""

    # Shared secret guarding the internal grant endpoint (payment → access).
    internal_token: str


@lru_cache
def get_settings() -> Settings:
    """Return a process-wide cached Settings instance."""
    return Settings()
