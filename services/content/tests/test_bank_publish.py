"""Exercise atomic publication against real Postgres, using a disposable schema."""

import importlib.util
import os
from pathlib import Path
from types import SimpleNamespace
from uuid import uuid4

import pytest
from alembic.migration import MigrationContext
from alembic.operations import Operations
from sqlalchemy import text
from sqlalchemy.ext.asyncio import create_async_engine

pytest.importorskip("lxml")
from app import sync_bank  # noqa: E402
from app.bank_editions import Edition, read_edition, save_edition  # noqa: E402
from app.bank_source import CatalogRejected  # noqa: E402

DSN = os.getenv("BANK_TEST_DATABASE_URL")
pytestmark = pytest.mark.skipif(not DSN, reason="requires BANK_TEST_DATABASE_URL")


def migrate(connection):
    path = Path(__file__).parents[1] / "alembic/versions/0017_task_bank.py"
    spec = importlib.util.spec_from_file_location("bank_migration", path)
    module = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(module)
    with Operations.context(MigrationContext.configure(connection)):
        module.upgrade()


@pytest.fixture
async def connection():
    engine = create_async_engine(DSN)
    schema = "bank_test_" + uuid4().hex
    try:
        async with engine.connect() as conn:
            await conn.execute(text(f"CREATE SCHEMA {schema}"))
            await conn.execute(text(f"SET search_path TO {schema}"))
            await conn.run_sync(migrate)
            await conn.commit()
            try:
                yield conn
            finally:
                await conn.rollback()
                await conn.execute(text(f"DROP SCHEMA {schema} CASCADE"))
                await conn.commit()
    finally:
        await engine.dispose()


async def test_publication_and_editorial_changes(connection, monkeypatch):
    groups = [str(i) for i in range(1, 28) if i not in (19, 20, 21)] + ["19-21"]
    tasks = [
        {
            "sourceId": i * 10 + j,
            "number": n,
            "difficulty": 0,
            "created": "2026-01-01T00:00:00Z",
            "html": "<p>Source</p>",
            "answer": "1",
            "files": [],
        }
        for i, n in enumerate(groups, 1)
        for j in range(6)
    ]
    monkeypatch.setattr(sync_bank, "build", lambda _: (tasks, set()))
    monkeypatch.setattr(sync_bank, "get_settings", lambda: None)
    args = SimpleNamespace(every=0, bootstrap=None, feed_dir=None)

    async def publish():
        await connection.commit()
        await sync_bank.sync(connection, args)
        return await connection.scalar(text("SELECT active FROM content_bank_state"))

    first = await publish()
    assert await publish() == first
    current = await read_edition(connection, 10)
    await save_edition(
        connection,
        10,
        Edition(token=current["token"], html="<p>Edited</p>", answer="2", difficulty=3),
    )
    await connection.commit()
    tasks[0]["answer"] = "3"
    second = await publish()
    assert second != first
    edited = await read_edition(connection, 10)
    assert edited["body"]["answer"] == "2" and edited["original"]["answer"] == "3"
    assert edited["base_digest"] != edited["digest"] and edited["difficulty"] == 3
    # A single missed listing does not remove a task; two completed scans confirm it.
    missing = tasks.pop(1)
    assert await publish() == second
    third = await publish()
    assert third != second
    stored = await connection.scalar(
        text("SELECT count(*) FROM content_bank_item WHERE release_id=:v AND source_id=:id"),
        {"v": third, "id": missing["sourceId"]},
    )
    assert stored == 0
    tasks.pop(0)
    tasks.pop(0)
    with pytest.raises(CatalogRejected):
        await publish()
    assert await connection.scalar(text("SELECT active FROM content_bank_state")) == third


async def test_scheduler_and_failed_media_keep_active_release(connection, monkeypatch, tmp_path):
    release = await connection.scalar(
        text("INSERT INTO content_bank_release DEFAULT VALUES RETURNING id")
    )
    await connection.execute(
        text("UPDATE content_bank_state SET active=:v,last_success=now()"), {"v": release}
    )
    await connection.commit()
    args = SimpleNamespace(every=604800, bootstrap=None, feed_dir=None)

    def offline(_):
        pytest.fail("A restarted worker should not fetch a fresh catalog again before it is due")

    monkeypatch.setattr(sync_bank, "build", offline)
    assert 604790 <= await sync_bank.sync(connection, args) <= 604800
    await connection.commit()
    groups = [str(i) for i in range(1, 28) if i not in (19, 20, 21)] + ["19-21"]
    tasks = [
        {
            "sourceId": i,
            "number": n,
            "difficulty": 0,
            "created": "2026-01-01T00:00:00Z",
            "html": "text",
            "answer": "1",
            "files": [{"name": "input.txt", "url": "/task-bank/media/" + "a" * 64 + ".txt"}],
        }
        for i, n in enumerate(groups, 1)
    ]
    monkeypatch.setattr(sync_bank, "PUBLIC", tmp_path)
    monkeypatch.setattr(sync_bank, "build", lambda _: (tasks, set()))
    monkeypatch.setattr(sync_bank, "get_settings", lambda: None)
    args.every = 0
    with pytest.raises(FileNotFoundError):
        await sync_bank.sync(connection, args)
    assert await connection.scalar(text("SELECT active FROM content_bank_state")) == release
    assert await connection.scalar(text("SELECT count(*) FROM content_bank_release")) == 1
