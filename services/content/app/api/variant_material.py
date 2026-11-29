"""Serve published variant conditions and pinned task cards through the course gate."""

import re
from html import escape
from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy import text

from app.api.deps import CourseAccessDep, SessionDep, SettingsDep
from app.core.storage import presigned_get_url


def require_variant_course(course: str, _access: CourseAccessDep):
    if course != "ege-full-2027":
        raise HTTPException(404, "Варианты не подключены к этому курсу")


router = APIRouter(prefix="/content/variants", dependencies=[Depends(require_variant_course)])
IMAGE = re.compile(r'src="(task-bank/media/[0-9a-f]{64}\.[a-z0-9]+)"')


def condition(body, settings):
    return {
        "html": IMAGE.sub(
            lambda m: 'src="' + escape(presigned_get_url(m[1], settings), quote=True) + '"',
            body["html"],
        ),
        "files": [
            {
                "name": f["name"],
                "url": presigned_get_url(f["key"], settings, download_name=f["name"]),
            }
            for f in body["files"]
        ],
    }


def card(row, settings):
    body = row.body
    result = {k: body[k] for k in ("number", "sourceId", "rows", "columns")}
    result.update(id=row.task_id, **condition(body, settings))
    if "context" in body:
        result["context"] = condition(body["context"], settings)
    return result


@router.get("/{variant_id}/material")
async def material(
    variant_id: str, session: SessionDep, settings: SettingsDep, revision: UUID | None = None
):
    rows = (
        await session.execute(
            text("""
        SELECT r.id AS release_id, r.kim, v.name, t.id AS task_id, t.body
        FROM content_variant_publication p JOIN content_variants v ON v.id=p.variant_id
        JOIN content_variant_release current ON current.id=p.release_id
        JOIN content_variant_release r ON r.kim=current.kim AND r.id=coalesce(:revision,p.release_id)
        JOIN content_variant_release_item i ON i.release_id=r.id
        JOIN content_variant_task_revision t ON t.id=i.task_id
        WHERE p.variant_id=:variant ORDER BY i.number
    """),
            {"variant": variant_id, "revision": revision},
        )
    ).all()
    if not rows:
        raise HTTPException(404, "Редакция варианта недоступна")
    return {
        "version": rows[0].release_id,
        "kim": rows[0].kim,
        "title": rows[0].name,
        "tasks": [card(row, settings) for row in rows],
    }


@router.post("/favorite-tasks")
async def favorite_tasks(ids: list[UUID], session: SessionDep, settings: SettingsDep):
    if len(ids) > 100:
        raise HTTPException(422, "За один запрос можно получить до 100 заданий")
    rows = await session.execute(
        text("""
        SELECT DISTINCT ON (t.id) t.id AS task_id,t.body,p.variant_id,v.name
        FROM content_variant_task_revision t
        JOIN content_variant_release r ON r.kim=t.kim
        JOIN content_variant_publication p ON p.release_id=r.id
        JOIN content_variants v ON v.id=p.variant_id
        WHERE t.id=ANY(:ids) ORDER BY t.id,p.variant_id
    """),
        {"ids": ids},
    )
    return [dict(card(row, settings), variantId=row.variant_id, title=row.name) for row in rows]


@router.get("/{variant_id}/publication")
async def publication(variant_id: str, session: SessionDep):
    rows = (
        await session.execute(
            text("""
        SELECT p.release_id,t.body->'rows' AS rows,t.body->'columns' AS columns
        FROM content_variant_publication p
        JOIN content_variant_release_item i ON i.release_id=p.release_id
        JOIN content_variant_task_revision t ON t.id=i.task_id
        WHERE p.variant_id=:id ORDER BY i.number
    """),
            {"id": variant_id},
        )
    ).all()
    if not rows:
        raise HTTPException(404, "Вариант недоступен")
    return {"version": rows[0].release_id, "layout": [[r.rows, r.columns] for r in rows]}
