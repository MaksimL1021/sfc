"""Client for the access service — payment grants access after a paid purchase.

Kept behind a Protocol so the payment service can be unit-tested with a fake.
"""

from typing import Protocol

import httpx

from app.core.config import Settings
from sfc_schemas.access import AccessGrantRequest, AccessGrantSchema


class AccessClient(Protocol):
    """Grants or extends access via the access service's internal endpoint."""

    async def grant(self, request: AccessGrantRequest) -> AccessGrantSchema:
        """Grant/extend access and return the updated grant."""
        ...


class HttpAccessClient:
    """Talks to the access service over HTTP with the shared internal token."""

    def __init__(self, settings: Settings) -> None:
        self._base_url = settings.access_url.rstrip("/")
        self._internal_token = settings.internal_token

    async def grant(self, request: AccessGrantRequest) -> AccessGrantSchema:
        async with httpx.AsyncClient(timeout=10.0) as client:
            response = await client.post(
                f"{self._base_url}/access/grant",
                json=request.model_dump(mode="json"),
                headers={"X-Internal-Token": self._internal_token},
            )
        response.raise_for_status()
        return AccessGrantSchema.model_validate(response.json())
