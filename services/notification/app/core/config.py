"""Application settings loaded from environment / .env."""

from functools import lru_cache

from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    """Runtime configuration for the notification service."""

    model_config = SettingsConfigDict(env_file=".env", extra="ignore")

    # SMTP relay. Defaults target MailHog (docker-compose.local) so dev never
    # sends real mail — messages land in MailHog's web inbox instead. Point these
    # at a real relay (e.g. Gmail) to deliver to real inboxes.
    smtp_host: str = "localhost"
    smtp_port: int = 1025
    smtp_username: str = ""
    smtp_password: str = ""
    smtp_use_tls: bool = False  # implicit TLS (SMTPS, usually port 465)
    smtp_start_tls: bool = False  # STARTTLS upgrade (usually port 587)
    smtp_from: str = "SFC <no-reply@sfc.local>"

    # Human-facing product name used in email copy.
    product_name: str = "SFC"

    # Path prefix behind the reverse proxy (e.g. "/api/notification"); empty at root.
    root_path: str = ""


@lru_cache
def get_settings() -> Settings:
    """Return a process-wide cached Settings instance."""
    return Settings()
