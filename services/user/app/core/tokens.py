"""One-time email-change codes, kept in Redis with a short TTL.

A six-digit code maps to the pending change (which user, which new email). It is
single-use: a correct guess deletes it. A wrong guess leaves it in place, so a
typo doesn't force the user to request a fresh code.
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
    """The change a confirmation code stands for."""

    user_id: UUID
    new_email: str


def generate_code() -> str:
    """Return a fresh six-digit numeric confirmation code (zero-padded)."""
    return f"{secrets.randbelow(1_000_000):06d}"


class EmailChangeCodeStore(Protocol):
    """Issues and verifies one-time email-change codes, keyed by user id."""

    async def issue(self, change: PendingEmailChange, ttl_seconds: int) -> str:
        """Create a fresh code for the pending change and return it."""
        ...

    async def verify(self, user_id: UUID, code: str) -> PendingEmailChange | None:
        """Return the pending change if the code matches (and invalidate it), else None."""
        ...


class RedisEmailChangeCodeStore:
    """Redis-backed :class:`EmailChangeCodeStore`.

    Only one pending change is live per user: issuing again overwrites the
    previous one, so re-requesting a change is safe.
    """

    def __init__(self, redis: Redis) -> None:
        self._redis = redis

    def _key(self, user_id: UUID) -> str:
        return _KEY_PREFIX + str(user_id)

    async def issue(self, change: PendingEmailChange, ttl_seconds: int) -> str:
        code = generate_code()
        payload = json.dumps({"code": code, "new_email": change.new_email})
        await self._redis.set(self._key(change.user_id), payload, ex=ttl_seconds)
        return code

    async def verify(self, user_id: UUID, code: str) -> PendingEmailChange | None:
        key = self._key(user_id)
        raw = await self._redis.get(key)
        if raw is None:
            return None
        try:
            data = json.loads(raw)
            stored_code = str(data["code"])
            new_email = str(data["new_email"])
        except (ValueError, KeyError, TypeError):
            return None
        # Constant-time compare so a wrong code leaks no timing signal.
        if not secrets.compare_digest(stored_code, code):
            return None
        await self._redis.delete(key)
        return PendingEmailChange(user_id=user_id, new_email=new_email)
