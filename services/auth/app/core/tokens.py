"""One-time user tokens (email verification, password reset), kept in Redis.

Tokens are opaque random strings mapped to the user id they act on. They are
single-use: consuming a token deletes it, so a link works once. Verification and
reset tokens live under different key prefixes so they can never be swapped.
"""

import secrets
from typing import Protocol
from uuid import UUID

from redis.asyncio import Redis

VERIFY_PREFIX = "auth:verify:"
RESET_PREFIX = "auth:reset:"


class UserTokenStore(Protocol):
    """Issues and consumes one-time tokens tied to a user id."""

    async def issue(self, user_id: UUID, ttl_seconds: int) -> str:
        """Create a fresh token for the user and return it."""
        ...

    async def consume(self, token: str) -> UUID | None:
        """Return the user id for a valid token and invalidate it, else None."""
        ...


# Backwards-compatible alias: the email-verification flow refers to this name.
VerificationTokenStore = UserTokenStore


class RedisUserTokenStore:
    """Redis-backed :class:`UserTokenStore`, scoped by a key prefix."""

    def __init__(self, redis: Redis, key_prefix: str = VERIFY_PREFIX) -> None:
        self._redis = redis
        self._prefix = key_prefix

    async def issue(self, user_id: UUID, ttl_seconds: int) -> str:
        token = secrets.token_urlsafe(32)
        await self._redis.set(self._prefix + token, str(user_id), ex=ttl_seconds)
        return token

    async def consume(self, token: str) -> UUID | None:
        raw = await self._redis.getdel(self._prefix + token)
        if raw is None:
            return None
        value = raw.decode() if isinstance(raw, bytes) else str(raw)
        try:
            return UUID(value)
        except ValueError:
            return None


# Kept for readability at call sites (the verification store is the default).
RedisVerificationTokenStore = RedisUserTokenStore
