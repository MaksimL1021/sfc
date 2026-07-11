"""Application settings loaded from environment / .env."""

from functools import lru_cache

from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    """Runtime configuration for the course service."""

    model_config = SettingsConfigDict(env_file=".env", extra="ignore")

    # Shared infra database (the course service owns the ``courses`` table).
    database_url: str

    # Path prefix the service is mounted under behind the reverse proxy (e.g. "/api").
    root_path: str = ""


@lru_cache
def get_settings() -> Settings:
    """Return a process-wide cached Settings instance."""
    return Settings()
