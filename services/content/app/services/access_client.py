"""Client for the access service — content is paid, so requests are gated by the
caller's course access grant.

Kept behind a Protocol so the gate is unit-testable with a fake. Reads the user's
grants by forwarding their token to ``GET /access/me`` (same secret validates it).
"""

from typing import Protocol

import httpx

from app.core.config import Settings
from sfc_schemas.access import AccessGrantSchema


class AccessClient(Protocol):
    """Reads a user's course access grants."""

    async def list_access(self, token: str) -> list[AccessGrantSchema]:
        """Return the grants of the user owning ``token``."""
        ...


class HttpAccessClient:
    """Talks to the access service over HTTP, forwarding the caller's bearer token."""

    def __init__(self, settings: Settings) -> None:
        self._base_url = settings.access_url.rstrip("/")

    async def list_access(self, token: str) -> list[AccessGrantSchema]:
        async with httpx.AsyncClient(timeout=10.0) as client:
            response = await client.get(
                f"{self._base_url}/access/me",
                headers={"Authorization": f"Bearer {token}"},
            )
        response.raise_for_status()
        return [AccessGrantSchema.model_validate(item) for item in response.json()]
