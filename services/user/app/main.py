"""User service ASGI entrypoint."""

import logging
from collections.abc import AsyncIterator
from contextlib import asynccontextmanager

from fastapi import FastAPI
from fastapi.concurrency import run_in_threadpool

from app.api.deps import get_storage
from app.api.health import router as health_router
from app.api.routes import router as users_router
from app.core.config import get_settings

logger = logging.getLogger(__name__)


@asynccontextmanager
async def lifespan(app: FastAPI) -> AsyncIterator[None]:
    """Ensure the avatar bucket exists on startup (best-effort, never blocks boot)."""
    ensure_bucket = getattr(get_storage(), "ensure_bucket", None)
    if ensure_bucket is not None:
        try:
            await run_in_threadpool(ensure_bucket)
        except Exception:  # noqa: BLE001 - storage may be booting; avatars just wait
            logger.exception("Could not ensure the avatar bucket exists")
    yield


def create_app() -> FastAPI:
    """Build and configure the FastAPI application."""
    app = FastAPI(
        title="SFC User Service",
        version="0.1.0",
        root_path=get_settings().root_path,
        lifespan=lifespan,
    )
    app.include_router(health_router)
    app.include_router(users_router)
    return app


app = create_app()
