"""Read the published task bank through the same course gate as workbooks."""

import re
from html import escape
from typing import Annotated, Literal

from fastapi import APIRouter, Depends, HTTPException, Query
from pydantic import BaseModel, Field
from sqlalchemy import text

from app.api.deps import CourseAccessDep, EditorDep, SessionDep, SettingsDep
from app.bank_editions import Edition, read_edition, save_edition
from app.core.storage import presigned_get_url


def require_bank_course(course: str, _access: CourseAccessDep):
    if course != "ege-full-2027":
        raise HTTPException(404, "Банк не подключён к этому курсу")


router = APIRouter(prefix="/content/task-bank", dependencies=[Depends(require_bank_course)])
ORDER = {
    "easy": "difficulty ASC, r.created DESC, i.source_id DESC",
    "hard": "difficulty DESC, r.created DESC, i.source_id DESC",
    "new": "r.created DESC, i.source_id DESC",
    "old": "r.created ASC, i.source_id ASC",
}
SELECT = """
    SELECT i.source_id, r.number, COALESCE(o.difficulty,r.difficulty) AS difficulty,
           COALESCE(o.body,r.body) AS body, r.body->>'sourceLabel' AS source_label
    FROM content_bank_item i JOIN content_bank_revision r USING(digest)
    LEFT JOIN content_bank_override o ON o.source_id=i.source_id
    WHERE i.release_id=:v AND NOT COALESCE(o.hidden,false)
"""
IMAGE = re.compile(r'src="(task-bank/media/[0-9a-f]{64}\.[a-z0-9]+)"')


PositiveId = Annotated[int, Field(gt=0, le=2**31 - 1)]
ReleaseId = Annotated[int, Field(gt=0, le=2**63 - 1)]


def card(row, settings, version):
    body = row.body
    return {
        "sourceId": row.source_id,
        "sourceLabel": row.source_label,
        "version": version,
        "number": row.number,
        "difficulty": row.difficulty,
        "html": IMAGE.sub(
            lambda m: 'src="' + escape(presigned_get_url(m[1], settings), quote=True) + '"',
            body["html"],
        ),
        "answer": body["answer"],
        "files": [{"name": f["name"]} for f in body["files"]],
    }


@router.get("")
async def search(
    session: SessionDep,
    settings: SettingsDep,
    number: str | None = None,
    id: PositiveId | None = None,
    sort: Literal["easy", "hard", "new", "old"] = "easy",
    offset: Annotated[int, Query(ge=0, le=2**31 - 1)] = 0,
    version: ReleaseId | None = None,
):
    if (number is None) == (id is None):
        raise HTTPException(422, "Укажите номер или ID")
    active = await session.scalar(text("SELECT active FROM content_bank_state"))
    if active is None:
        raise HTTPException(503, "Банк загружается")
    release = active if version is None else version
    condition = "i.source_id=:value" if id is not None else "r.number=:value"
    params = {"v": release, "value": id if id is not None else number, "offset": offset}
    rows = (
        await session.execute(
            text(SELECT + f" AND {condition} ORDER BY {ORDER[sort]} LIMIT 25 OFFSET :offset"),
            params,
        )
    ).all()
    return {
        "version": release,
        "more": len(rows) > 24,
        "items": [card(r, settings, release) for r in rows[:24]],
    }


class BankIds(BaseModel):
    ids: list[PositiveId] = Field(max_length=100)


@router.post("/favorites")
async def favorites(ids: BankIds, session: SessionDep, settings: SettingsDep):
    version = await session.scalar(text("SELECT active FROM content_bank_state"))
    rows = await session.execute(
        text(SELECT + " AND i.source_id=ANY(:ids) ORDER BY i.source_id"),
        {"v": version, "ids": ids.ids},
    )
    return [card(r, settings, version) for r in rows]


@router.get("/{task_id}/files/{slot}")
async def download(
    task_id: PositiveId,
    slot: int,
    session: SessionDep,
    settings: SettingsDep,
    version: ReleaseId | None = None,
):
    if version is None:
        version = await session.scalar(text("SELECT active FROM content_bank_state"))
    row = (
        await session.execute(text(SELECT + " AND i.source_id=:id"), {"v": version, "id": task_id})
    ).first()
    if not row or not 0 <= slot < len(row.body["files"]):
        raise HTTPException(404, "Вложение не найдено")
    attachment = row.body["files"][slot]
    return {"url": presigned_get_url(attachment["key"], settings, download_name=attachment["name"])}


@router.get("/availability")
async def available(session: SessionDep):
    return {"available": bool(await session.scalar(text("SELECT active FROM content_bank_state")))}


@router.get("/status")
async def status(session: SessionDep, _editor: EditorDep):
    state = (
        (
            await session.execute(
                text("""SELECT active,last_success,last_failure,error,
        cardinality(pending_missing) AS pending_missing FROM content_bank_state""")
            )
        )
        .mappings()
        .one()
    )
    reviews = (
        (
            await session.execute(
                text("""SELECT i.source_id FROM content_bank_item i
        JOIN content_bank_override o ON o.source_id=i.source_id
        WHERE i.release_id=:v AND o.base_digest IS NOT NULL AND o.base_digest<>i.digest
        ORDER BY i.source_id"""),
                {"v": state["active"]},
            )
        )
        .scalars()
        .all()
    )
    return {**state, "needs_review": reviews}


@router.get("/{task_id}/edition")
async def editor_source(task_id: PositiveId, session: SessionDep, _editor: EditorDep):
    return await read_edition(session, task_id)


@router.put("/{task_id}/edition")
async def edit(task_id: PositiveId, draft: Edition, session: SessionDep, _editor: EditorDep):
    return await save_edition(session, task_id, draft)
