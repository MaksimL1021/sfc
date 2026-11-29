"""Content service ASGI entrypoint."""

from fastapi import FastAPI

from app.api.bank import router as bank_router
from app.api.health import router as health_router
from app.api.routes import router as content_router
from app.api.variant_material import router as variant_material_router
from app.core.config import get_settings


def create_app() -> FastAPI:
    """Build and configure the FastAPI application."""
    app = FastAPI(
        title="SFC Content Service",
        version="0.1.0",
        root_path=get_settings().root_path,
    )
    app.include_router(bank_router)
    app.include_router(variant_material_router)
    app.include_router(health_router)
    app.include_router(content_router)
    return app


app = create_app()
