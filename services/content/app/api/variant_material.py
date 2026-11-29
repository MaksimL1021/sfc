"""Serve published variant conditions and pinned task cards through the course gate."""

import re
from html import escape
from secrets import compare_digest
from typing import Annotated
from uuid import UUID

from fastapi import APIRouter, Depends, Header, HTTPException
from sqlalchemy import text

from app.api.deps import CourseAccessDep, SessionDep, SettingsDep
from app.core.storage import presigned_get_url
from sfc_schemas.variant import AnswerGrid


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


def require_grader(settings: SettingsDep, x_internal_token: Annotated[str | None, Header()] = None):
    if not settings.internal_token or not compare_digest(
        (x_internal_token or "").encode(), settings.internal_token.encode()
    ):
        raise HTTPException(403, "Требуется сервисный доступ")


@router.post("/{variant_id}/releases/{revision}/grade", dependencies=[Depends(require_grader)])
async def grade(variant_id: str, revision: UUID, answers: list[AnswerGrid], session: SessionDep):
    rows = (
        await session.execute(
            text("""
        SELECT t.number,t.answer,t.body,r.grading FROM content_variant_publication p
        JOIN content_variant_release active ON active.id=p.release_id
        JOIN content_variant_release r ON r.kim=active.kim AND r.id=:revision
        JOIN content_variant_release_item i ON i.release_id=r.id
        JOIN content_variant_task_revision t ON t.id=i.task_id
        WHERE p.variant_id=:variant ORDER BY i.number
    """),
            {"revision": revision, "variant": variant_id},
        )
    ).all()
    if not rows:
        raise HTTPException(404, "Редакция недоступна")
    if len(answers) != len(rows):
        raise HTTPException(422, "Неполный набор ответов")
    if rows[0].grading["rules"] != "ege-27-v1":
        raise HTTPException(503, "Правила проверки недоступны")
    scores = []
    for row, grid in zip(rows, answers, strict=True):
        if len(grid) > row.body["rows"] or any(len(line) > row.body["columns"] for line in grid):
            raise HTTPException(422, f"Размер ответа для № {row.number} превышает размер таблицы")
        cells = [[v.strip().casefold() for v in line] for line in grid]
        while cells and not any(cells[-1]):
            cells.pop()
        expected = (
            [[row.answer.strip().casefold()]]
            if row.body["rows"] == row.body["columns"] == 1
            else [line.casefold().split() for line in row.answer.splitlines()]
        )
        maximum = 2 if row.number in (26, 27) else 1
        points = 0
        if cells == expected:
            points = maximum
        elif row.number == 26 and cells:
            points = int(
                any(a == b for a, b in zip(cells[0], expected[0], strict=False))
                or cells[0] == expected[0][::-1]
            )
        elif row.number == 27:
            points = int(
                sum(
                    a == b
                    for actual, correct in zip(cells, expected, strict=False)
                    for a, b in zip(actual, correct, strict=False)
                )
                >= 2
            )
        scores.append({"number": row.number, "points": points, "max": maximum, "key": row.answer})
    total = sum(item["points"] for item in scores)
    scale = rows[0].grading["secondary"]
    return {"rows": scores, "primary": total, "secondary": scale[total] if scale else None}


@router.head("/course-access", status_code=204)
async def course_access():
    """Allow progress to gate a learner's history even after a catalog card is removed."""
