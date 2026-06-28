"""Integration tests for the auth HTTP API against a real PostgreSQL database.

Skipped unless TEST_DATABASE_URL is set. CI sets it; to run locally point it at
the docker-compose postgres, e.g.:
    TEST_DATABASE_URL=postgresql+asyncpg://sfc:changeme@localhost:5432/sfc pytest
"""

import os
import uuid
from collections.abc import AsyncIterator

import pytest

if not os.getenv("TEST_DATABASE_URL"):
    pytest.skip("TEST_DATABASE_URL not set", allow_module_level=True)

# Imported below the skip guard so the app is only loaded when the DB is present.
DB_URL = os.environ["TEST_DATABASE_URL"]

import pytest_asyncio
from app.db.base import Base
from app.db.session import get_session
from app.main import app
from httpx import ASGITransport, AsyncClient
from sqlalchemy.ext.asyncio import AsyncSession, async_sessionmaker, create_async_engine


@pytest_asyncio.fixture
async def client() -> AsyncIterator[AsyncClient]:
    """HTTP client wired to a fresh schema on the test database."""
    engine = create_async_engine(DB_URL)
    sessionmaker = async_sessionmaker(engine, expire_on_commit=False)

    async with engine.begin() as conn:
        await conn.run_sync(Base.metadata.create_all)

    async def override_session() -> AsyncIterator[AsyncSession]:
        async with sessionmaker() as session:
            try:
                yield session
                await session.commit()
            except Exception:
                await session.rollback()
                raise

    app.dependency_overrides[get_session] = override_session
    transport = ASGITransport(app=app)
    try:
        async with AsyncClient(transport=transport, base_url="http://test") as http:
            yield http
    finally:
        app.dependency_overrides.clear()
        async with engine.begin() as conn:
            await conn.run_sync(Base.metadata.drop_all)
        await engine.dispose()


def _registration() -> dict[str, str]:
    """A unique registration payload so tests stay independent."""
    return {
        "email": f"{uuid.uuid4().hex}@example.com",
        "password": "password123",
        "full_name": "Test User",
    }


async def test_full_auth_flow(client: AsyncClient) -> None:
    reg = _registration()

    created = await client.post("/auth/register", json=reg)
    assert created.status_code == 201, created.text
    assert created.json()["role"] == "student"
    assert "hashed_password" not in created.json()

    duplicate = await client.post("/auth/register", json=reg)
    assert duplicate.status_code == 409

    logged_in = await client.post(
        "/auth/login", json={"email": reg["email"], "password": reg["password"]}
    )
    assert logged_in.status_code == 200
    tokens = logged_in.json()

    me = await client.get("/auth/me", headers={"Authorization": f"Bearer {tokens['access_token']}"})
    assert me.status_code == 200
    assert me.json()["email"] == reg["email"]

    assert (await client.get("/auth/me")).status_code == 401

    refreshed = await client.post("/auth/refresh", json={"refresh_token": tokens["refresh_token"]})
    assert refreshed.status_code == 200
    assert refreshed.json()["access_token"]

    wrong_type = await client.post("/auth/refresh", json={"refresh_token": tokens["access_token"]})
    assert wrong_type.status_code == 401


async def test_login_with_wrong_password_is_rejected(client: AsyncClient) -> None:
    reg = _registration()
    await client.post("/auth/register", json=reg)
    bad = await client.post(
        "/auth/login", json={"email": reg["email"], "password": "wrong-password"}
    )
    assert bad.status_code == 401


async def test_health_reports_ok(client: AsyncClient) -> None:
    r = await client.get("/health")
    assert r.status_code == 200
    assert r.json() == {"status": "ok"}
