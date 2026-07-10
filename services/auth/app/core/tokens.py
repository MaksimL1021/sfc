"""One-time email-verification tokens, kept in Redis with a short TTL.

Tokens are opaque random strings mapped to the user id they verify. They are
single-use: consuming a token deletes it, so a verification link works once.
"""

import secrets
from typing import Protocol
from uuid import UUID

from redis.asyncio import Redis

_KEY_PREFIX = "auth:verify:"


class VerificationTokenStore(Protocol):
    """Issues and consumes one-time verification tokens for a user id."""

    async def issue(self, user_id: UUID, ttl_seconds: int) -> str:
        """Create a fresh token for the user and return it."""
        ...

    async def consume(self, token: str) -> UUID | None:
        """Return the user id for a valid token and invalidate it, else None."""
        ...


class RedisVerificationTokenStore:
    """Redis-backed :class:`VerificationTokenStore`."""

    def __init__(self, redis: Redis) -> None:
        self._redis = redis

    async def issue(self, user_id: UUID, ttl_seconds: int) -> str:
        token = secrets.token_urlsafe(32)
        await self._redis.set(_KEY_PREFIX + token, str(user_id), ex=ttl_seconds)
        return token

    async def consume(self, token: str) -> UUID | None:
        key = _KEY_PREFIX + token
        raw = await self._redis.getdel(key)
        if raw is None:
            return None
        value = raw.decode() if isinstance(raw, bytes) else str(raw)
        try:
            return UUID(value)
        except ValueError:
            return None
