"""Client for the user service — нужен только ради почты покупателя в чеке.

В access-токене почты нет (там id и роль), а чек по 54-ФЗ без адреса или телефона
банк не примет. Поэтому спрашиваем профиль у сервиса user, передавая токен самого
покупателя: отдельного внутреннего эндпоинта для этого не требуется, и сервис не
получает права читать чужие профили.

Ходим сюда только когда чеки включены (задана система налогообложения): иначе это
лишний поход по сети на каждой покупке.
"""

from typing import Protocol

import httpx

from app.core.config import Settings


class UserClient(Protocol):
    """Reads the buyer's email from the user service."""

    async def get_email(self, access_token: str) -> str | None:
        """Почта владельца токена; None, если узнать не удалось."""
        ...


class HttpUserClient:
    """Talks to the user service over HTTP."""

    def __init__(self, settings: Settings) -> None:
        self._base_url = settings.user_url.rstrip("/")

    async def get_email(self, access_token: str) -> str | None:
        try:
            async with httpx.AsyncClient(timeout=10.0) as client:
                response = await client.get(
                    f"{self._base_url}/users/me",
                    headers={"Authorization": f"Bearer {access_token}"},
                )
            response.raise_for_status()
        except httpx.HTTPError:
            # Чек — не повод не продать курс: без почты банк пришлёт его на
            # телефон, а если и его нет, откажет уже на Init, и это будет видно.
            return None
        email = response.json().get("email")
        return str(email) if email else None
