"""Avatar object storage (MinIO / S3), behind a Protocol so it can be faked in tests.

The MinIO SDK is synchronous, so blocking calls run in a threadpool to keep the
event loop free.
"""

import io
import json
import time
from typing import Protocol
from uuid import UUID

from fastapi.concurrency import run_in_threadpool
from minio import Minio
from minio.error import S3Error

from app.core.config import Settings

# Accepted upload content types mapped to the extension used for the object key.
EXT_BY_CONTENT_TYPE: dict[str, str] = {
    "image/png": "png",
    "image/jpeg": "jpg",
    "image/webp": "webp",
}


def _public_read_policy(bucket: str) -> str:
    """Bucket policy granting anonymous read (the gateway serves avatars publicly)."""
    return json.dumps(
        {
            "Version": "2012-10-17",
            "Statement": [
                {
                    "Effect": "Allow",
                    "Principal": {"AWS": ["*"]},
                    "Action": ["s3:GetObject"],
                    "Resource": [f"arn:aws:s3:::{bucket}/*"],
                }
            ],
        }
    )


class AvatarStorage(Protocol):
    """Stores an avatar image and returns its public URL."""

    async def save(self, *, user_id: UUID, data: bytes, ext: str, content_type: str) -> str:
        """Persist the image and return the public URL to display it."""
        ...


class MinioAvatarStorage:
    """Stores avatars in a MinIO/S3 bucket served publicly through the gateway."""

    def __init__(self, settings: Settings) -> None:
        self._client = Minio(
            settings.minio_endpoint,
            access_key=settings.minio_access_key,
            secret_key=settings.minio_secret_key,
            secure=settings.minio_secure,
        )
        self._bucket = settings.minio_bucket
        self._public_base = settings.avatar_public_base_url.rstrip("/")

    def ensure_bucket(self) -> None:
        """Create the bucket (public-read) on startup if it does not exist yet."""
        if not self._client.bucket_exists(self._bucket):
            self._client.make_bucket(self._bucket)
        self._client.set_bucket_policy(self._bucket, _public_read_policy(self._bucket))

    async def save(self, *, user_id: UUID, data: bytes, ext: str, content_type: str) -> str:
        object_name = f"{user_id}.{ext}"
        await run_in_threadpool(self._put, object_name, data, content_type)
        # Deterministic key (overwrites the previous avatar); a version query
        # busts the browser cache so the new image shows immediately.
        version = int(time.time())
        return f"{self._public_base}/{object_name}?v={version}"

    def _put(self, object_name: str, data: bytes, content_type: str) -> None:
        self._client.put_object(
            self._bucket,
            object_name,
            io.BytesIO(data),
            length=len(data),
            content_type=content_type,
        )


__all__ = ["AvatarStorage", "MinioAvatarStorage", "EXT_BY_CONTENT_TYPE", "S3Error"]
