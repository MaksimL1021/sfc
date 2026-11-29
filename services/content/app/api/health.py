"""Liveness / readiness endpoint used by monitoring and deploy checks."""

from fastapi import APIRouter
from sqlalchemy import text

from app.api.deps import SessionDep

router = APIRouter(tags=["health"])


@router.get("/health")
async def health(session: SessionDep) -> dict[str, str]:
    """Return ok when the service is up and the database is reachable."""
    await session.execute(text("SELECT 1"))
    return {"status": "ok"}


@router.get("/content/variants/import-health")
async def import_health(session: SessionDep):
    """Public operational totals only. Course material and keys stay behind the course gate."""
    row = (
        (
            await session.execute(
                text("SELECT finished_at,counts FROM content_variant_sync_summary WHERE singleton")
            )
        )
        .mappings()
        .first()
    )
    published = await session.scalar(text("SELECT count(*) FROM content_variant_publication"))
    bank_updated = await session.scalar(text("SELECT last_success FROM content_bank_state"))
    summary = dict(row) if row else None
    if summary:
        summary["media_failures"] = summary["counts"].pop("media_failures", {})
    return {
        "completed": row is not None,
        "last_run": summary,
        "published": published,
        "bank_updated_at": bank_updated,
    }
