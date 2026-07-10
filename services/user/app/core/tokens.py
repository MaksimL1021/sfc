"""One-time email-change tokens, kept in Redis with a short TTL.

A token maps to the pending change (which user, which new email) and is
single-use: consuming it deletes it, so a confirmation link works once.
"""

import json
import secrets
from dataclasses import dataclass
from typing import Protocol
from uuid import UUID

from redis.asyncio import Redis

_KEY_PREFIX = "user:email-change:"


@dataclass(frozen=True)
class PendingEmailChange:
    """The change a confirmation token stands for."""

    user_id: UUID
    new_email: str


class EmailChangeTokenStore(Protocol):
    """Issues and consumes one-time email-change tokens."""

    async def issue(self, change: PendingEmailChange, ttl_seconds: int) -> str:
        """Create a fresh token for the pending change and return it."""
        ...

    async def consume(self, token: str) -> PendingEmailChange | None:
        """Return the pending change for a valid token and invalidate it, else None."""
        ...


class RedisEmailChangeTokenStore:
    """Redis-backed :class:`EmailChangeTokenStore`."""

    def __init__(self, redis: Redis) -> None:
        self._redis = redis

    async def issue(self, change: PendingEmailChange, ttl_seconds: int) -> str:
        token = secrets.token_urlsafe(32)
        payload = json.dumps({"user_id": str(change.user_id), "new_email": change.new_email})
        await self._redis.set(_KEY_PREFIX + token, payload, ex=ttl_seconds)
        return token

    async def consume(self, token: str) -> PendingEmailChange | None:
        raw = await self._redis.getdel(_KEY_PREFIX + token)
        if raw is None:
            return None
        try:
            data = json.loads(raw)
            return PendingEmailChange(
                user_id=UUID(data["user_id"]), new_email=str(data["new_email"])
            )
        except (ValueError, KeyError, TypeError):
            return None
