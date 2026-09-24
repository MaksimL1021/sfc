"""Client for the course service — проверка, что курс вообще существует.

Нужен только на записи: объявление, опубликованное в курс с опечаткой в
идентификаторе, попадало бы в базу и не показывалось никому. Чтение курс не
проверяет: там уже стоит гейт по активному доступу.

За Protocol, как и access-клиент, чтобы правило было тестируемо подделкой.
"""

from typing import Protocol

import httpx

from app.core.config import Settings


class CourseClient(Protocol):
    """Отвечает, есть ли такой курс в каталоге."""

    async def exists(self, course_id: str) -> bool:
        """True, если курс есть; False, если каталог его не знает."""
        ...


class HttpCourseClient:
    """Ходит в каталог курсов по HTTP. Каталог публичный, токен не нужен."""

    def __init__(self, settings: Settings) -> None:
        self._base_url = settings.course_url.rstrip("/")

    async def exists(self, course_id: str) -> bool:
        async with httpx.AsyncClient(timeout=10.0) as client:
            response = await client.get(f"{self._base_url}/courses/{course_id}")
        if response.status_code == httpx.codes.NOT_FOUND:
            return False
        response.raise_for_status()
        return True
