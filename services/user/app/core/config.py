"""Application settings loaded from environment / .env."""

from functools import lru_cache

from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    """Runtime configuration for the user service."""

    model_config = SettingsConfigDict(env_file=".env", extra="ignore")

    # Shared with the auth service: same DB (users table) and same JWT secret,
    # so access tokens issued by auth validate here without a network hop.
    database_url: str
    secret_key: str
    jwt_algorithm: str = "HS256"

    root_path: str = ""

    # Redis holds one-time email-change tokens (token -> user id + new email).
    redis_url: str = "redis://localhost:6379/0"
    email_change_ttl_minutes: int = 60 * 24

    # Notification service (sends the "confirm your new email" message).
    notification_url: str = "http://localhost:8002"
    # Public site origin used to build the absolute confirmation link.
    public_base_url: str = "http://localhost:8080"

    # MinIO / S3 object storage for avatars.
    minio_endpoint: str = "localhost:9000"
    minio_access_key: str = "minioadmin"
    minio_secret_key: str = "minioadmin"
    minio_bucket: str = "avatars"
    minio_secure: bool = False
    # Public URL prefix under which the gateway serves the avatars bucket.
    avatar_public_base_url: str = "/media/avatars"
    # Reject uploads larger than this (bytes). Default 2 MiB.
    avatar_max_bytes: int = 2 * 1024 * 1024


@lru_cache
def get_settings() -> Settings:
    """Return a process-wide cached Settings instance."""
    return Settings()
