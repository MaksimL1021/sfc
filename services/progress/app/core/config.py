"""Application settings loaded from environment / .env."""

from functools import lru_cache

from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    """Runtime configuration for the progress service."""

    model_config = SettingsConfigDict(env_file=".env", extra="ignore")

    # Shared infra database (the progress service owns the ``progress_flags`` table).
    database_url: str
    # Same JWT secret as auth, so access tokens validate here without a network hop.
    secret_key: str
    jwt_algorithm: str = "HS256"

    root_path: str = ""


@lru_cache
def get_settings() -> Settings:
    """Return a process-wide cached Settings instance."""
    return Settings()
