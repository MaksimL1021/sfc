"""Liveness endpoint used by monitoring and deploy checks."""

from fastapi import APIRouter

router = APIRouter(tags=["health"])


@router.get("/health")
async def health() -> dict[str, str]:
    """Return ok when the service is up (no external dependencies to probe)."""
    return {"status": "ok"}
