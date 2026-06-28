"""Auth service ASGI entrypoint."""

from fastapi import FastAPI

from app.api.routes import router


def create_app() -> FastAPI:
    """Build and configure the FastAPI application."""
    app = FastAPI(title="SFC Auth Service", version="0.1.0")
    app.include_router(router)
    return app


app = create_app()
