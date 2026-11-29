"""Persist drafts, committed grids and immutable exam results for the current learner."""

import json
from typing import Annotated
from uuid import UUID

import httpx
from fastapi import APIRouter, Depends, HTTPException, Path
from pydantic import BaseModel, Field
from sqlalchemy import text

from app.api.deps import BearerDep, CurrentUserIdDep, SessionDep, SettingsDep
from sfc_schemas.variant import AnswerGrid

Slug = Annotated[str, Path(pattern=r"^[a-zA-Z0-9_-]{1,64}$")]
router = APIRouter(prefix="/progress/{course}/variants/{variant_id}/attempts")


class MaterialClient:
    def __init__(self, http, variant_id, internal_token):
        self.http = http
        self.path = f"/content/variants/{variant_id}"
        self.internal_token = internal_token

    async def fetch(self, method, path, **kwargs):
        try:
            response = await self.http.request(method, path, **kwargs)
            response.raise_for_status()
        except httpx.HTTPStatusError as exc:
            status = exc.response.status_code
            raise HTTPException(
                status if status < 500 else 503, "Материал варианта недоступен"
            ) from exc
        except httpx.RequestError as exc:
            raise HTTPException(503, "Сервис контента недоступен") from exc
        return response


async def material_client(
    course: Slug, variant_id: Slug, settings: SettingsDep, bearer: BearerDep, user: CurrentUserIdDep
):
    async with httpx.AsyncClient(
        base_url=settings.content_url,
        timeout=10,
        params={"course": course},
        headers={"Authorization": f"Bearer {bearer.credentials}"},
    ) as http:
        client = MaterialClient(http, variant_id, settings.internal_token)
        await client.fetch("HEAD", "/content/variants/course-access")
        yield client


MaterialDep = Annotated[MaterialClient, Depends(material_client)]


class Owner(BaseModel):
    course: str
    variant_id: str
    user: UUID


def owner(course: Slug, variant_id: Slug, user: CurrentUserIdDep):
    return Owner(course=course, variant_id=variant_id, user=user)


OwnerDep = Annotated[Owner, Depends(owner)]
SCOPE = "user_id=:user AND course_id=:course AND variant_id=:variant_id"
FIELDS = "id,release_id,layout,version,answers,drafts,current_number,started_at,submitted_at,result"


class Start(BaseModel):
    request_id: UUID


class Version(BaseModel):
    version: int = Field(ge=0)


class Edit(Version):
    number: int = Field(ge=1, le=27)
    grid: AnswerGrid
    save: bool


async def load(session, params, *, lock=False):
    row = (
        (
            await session.execute(
                text(
                    f"SELECT {FIELDS} FROM progress_variant_attempt WHERE {SCOPE} AND id=:id"
                    + (" FOR UPDATE" if lock else "")
                ),
                params,
            )
        )
        .mappings()
        .first()
    )
    if row is None:
        raise HTTPException(404, "Попытка не найдена")
    return row


@router.post("")
async def start(body: Start, actor: OwnerDep, client: MaterialDep, session: SessionDep):
    params = dict(actor.model_dump(), id=body.request_id)
    # Serialize starts for this learner/variant, including retries from two tabs.
    await session.execute(
        text("SELECT pg_advisory_xact_lock(hashtextextended(:scope,0))"),
        {"scope": f"{actor.user}/{actor.course}/{actor.variant_id}"},
    )
    row = (
        (
            await session.execute(
                text(f"""SELECT {FIELDS} FROM progress_variant_attempt WHERE {SCOPE}
        AND (id=:id OR submitted_at IS NULL) ORDER BY (id=:id) DESC LIMIT 1"""),
                params,
            )
        )
        .mappings()
        .first()
    )
    if row:
        return row
    publication = (await client.fetch("GET", client.path + "/publication")).json()
    params["release"] = UUID(publication["version"])
    params["layout"] = json.dumps(publication["layout"])
    row = (
        (
            await session.execute(
                text(f"""INSERT INTO progress_variant_attempt
        (id,user_id,course_id,variant_id,release_id,layout)
        VALUES (:id,:user,:course,:variant_id,:release,CAST(:layout AS jsonb))
        ON CONFLICT (id) DO NOTHING RETURNING {FIELDS}"""),
                params,
            )
        )
        .mappings()
        .first()
    )
    if row is None:
        raise HTTPException(409, "Идентификатор запроса уже использован")
    return row


@router.get("")
async def history(actor: OwnerDep, session: SessionDep, client: MaterialDep, offset: int = 0):
    return (
        (
            await session.execute(
                text(f"""SELECT id,release_id,started_at,submitted_at,result->'primary' AS primary
        FROM progress_variant_attempt WHERE {SCOPE} ORDER BY started_at DESC,id LIMIT 50 OFFSET :offset"""),
                dict(actor.model_dump(), offset=max(offset, 0)),
            )
        )
        .mappings()
        .all()
    )


@router.get("/{attempt}")
async def read(attempt: UUID, actor: OwnerDep, session: SessionDep, client: MaterialDep):
    return await load(session, dict(actor.model_dump(), id=attempt))


@router.put("/{attempt}/answer")
async def edit(
    attempt: UUID, body: Edit, actor: OwnerDep, session: SessionDep, client: MaterialDep
):
    params = dict(actor.model_dump(), id=attempt)
    row = await load(session, params, lock=True)
    if row.version != body.version or row.submitted_at:
        raise HTTPException(409, "Попытка изменилась")
    rows, columns = row.layout[body.number - 1]
    if len(body.grid) > rows or any(len(line) > columns for line in body.grid):
        raise HTTPException(422, "Размер ответа превышает размер таблицы")
    answers, drafts = dict(row.answers), dict(row.drafts)
    number = str(body.number)
    if body.save:
        answers[number] = body.grid
        drafts.pop(number, None)
    else:
        drafts[number] = body.grid
    params.update(answers=json.dumps(answers), drafts=json.dumps(drafts), number=body.number)
    return (
        (
            await session.execute(
                text(f"""UPDATE progress_variant_attempt SET
        answers=CAST(:answers AS jsonb), drafts=CAST(:drafts AS jsonb), current_number=:number,
        version=version+1 WHERE id=:id RETURNING {FIELDS}"""),
                params,
            )
        )
        .mappings()
        .one()
    )


@router.post("/{attempt}/submit")
async def submit(
    attempt: UUID, body: Version, actor: OwnerDep, session: SessionDep, client: MaterialDep
):
    params = dict(actor.model_dump(), id=attempt)
    row = await load(session, params, lock=True)
    if row.submitted_at:
        return row
    if row.version != body.version:
        raise HTTPException(409, "Сохранённые ответы изменились")
    grids = [row.answers.get(str(n), []) for n in range(1, 28)]
    result = (
        await client.fetch(
            "POST",
            f"{client.path}/releases/{row.release_id}/grade",
            json=grids,
            headers={"X-Internal-Token": client.internal_token},
        )
    ).json()
    return (
        (
            await session.execute(
                text(f"""UPDATE progress_variant_attempt SET result=CAST(:result AS jsonb),
        submitted_at=now(),drafts='{{}}',version=version+1 WHERE id=:id RETURNING {FIELDS}"""),
                dict(params, result=json.dumps(result)),
            )
        )
        .mappings()
        .one()
    )
