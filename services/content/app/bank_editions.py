"""Store teacher editions independently of source versions."""

import hashlib
import json
import re

import nh3
from fastapi import HTTPException
from pydantic import BaseModel, Field
from sqlalchemy import text

ALLOWED_TAGS = {
    "p",
    "br",
    "strong",
    "em",
    "b",
    "i",
    "u",
    "sup",
    "sub",
    "pre",
    "code",
    "table",
    "tbody",
    "thead",
    "tr",
    "td",
    "th",
    "col",
    "colgroup",
    "li",
    "ol",
    "ul",
    "blockquote",
    "span",
    "div",
    "h3",
    "img",
    "math",
    "semantics",
    "mrow",
    "msub",
    "msup",
    "mfrac",
    "msqrt",
    "mi",
    "mn",
    "mo",
    "mtext",
    "annotation",
}


class Edition(BaseModel):
    # Token of the source + current teacher edition, obtained from GET.
    token: str
    html: str | None = Field(default=None, max_length=400_000)
    answer: str | None = Field(default=None, max_length=50_000)
    difficulty: int | None = Field(default=None, ge=0, le=3)
    hidden: bool = False


async def read_edition(session, task_id):
    result = await session.execute(
        text("""SELECT i.digest,r.body AS original, o.base_digest,
        o.body,o.difficulty,COALESCE(o.hidden,false) AS hidden
        FROM content_bank_state s JOIN content_bank_item i ON i.release_id=s.active
        JOIN content_bank_revision r USING(digest)
        LEFT JOIN content_bank_override o ON o.source_id=i.source_id WHERE i.source_id=:id"""),
        {"id": task_id},
    )
    row = result.mappings().first()
    if not row:
        raise HTTPException(404, "Задача не найдена")
    edition = dict(row)
    edition["token"] = hashlib.sha256(json.dumps(edition, sort_keys=True).encode()).hexdigest()
    return edition


async def save_edition(session, task_id, draft):
    # Serialize two editors for this task. Source publishing can only move the active
    # pointer after our snapshot has been recorded.
    await session.execute(text("SELECT pg_advisory_xact_lock(170028,:id)"), {"id": task_id})
    await session.execute(text("SELECT active FROM content_bank_state FOR SHARE"))
    current = await read_edition(session, task_id)
    if current["token"] != draft.token:
        raise HTTPException(409, "Исходник или редакция уже изменились")
    body = None
    if draft.html is not None or draft.answer is not None:
        original = current["original"]
        body = dict(original)
        if draft.html is not None:

            def attribute(tag, name, value):
                if (
                    tag == "img"
                    and name == "src"
                    and (
                        not re.fullmatch(r"task-bank/media/[0-9a-f]{64}\.[a-z0-9]+", value)
                        or f'src="{value}"' not in original["html"]
                    )
                ):
                    return None
                if tag == "img" and name in {"width", "height"}:
                    return value if re.fullmatch(r"[1-9][0-9]{0,3}", value) else None
                if tag == "img" and name == "align":
                    return value if value == "middle" else None
                return value

            body["html"] = nh3.clean(
                draft.html,
                tags=ALLOWED_TAGS,
                attributes={
                    "img": {"src", "alt", "width", "height", "align"},
                    "td": {"rowspan", "colspan"},
                    "th": {"rowspan", "colspan"},
                },
                attribute_filter=attribute,
            )
        if draft.answer is not None:
            body["answer"] = draft.answer
    await session.execute(
        text("""INSERT INTO content_bank_override(source_id,base_digest,body,difficulty,hidden)
        VALUES(:id,:digest,CAST(:body AS jsonb),:difficulty,:hidden) ON CONFLICT(source_id) DO UPDATE
        SET base_digest=excluded.base_digest,body=excluded.body,difficulty=excluded.difficulty,hidden=excluded.hidden"""),
        {
            "id": task_id,
            "digest": current["digest"] if body else None,
            "body": json.dumps(body) if body else None,
            "difficulty": draft.difficulty,
            "hidden": draft.hidden,
        },
    )
    return await read_edition(session, task_id)
