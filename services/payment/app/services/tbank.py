"""Клиент интернет-эквайринга Т-Банка (API v2) — единственное место, где сервис
знает про провайдера.

Схема одностадийная (`PayType: "O"`): банк списывает деньги сразу, и успех — это
статус `CONFIRMED`. Двухстадийную (`AUTHORIZED` + отдельный `Confirm`) мы не
используем: доступ к курсу выдаётся мгновенно, держать холд незачем.

Подпись (`Token`) считается одинаково в обе стороны: берутся КОРНЕВЫЕ скалярные
поля (вложенные `Receipt` и `DATA` в подпись не идут), к ним добавляется пароль
терминала, ключи сортируются по алфавиту, значения склеиваются и хешируются
SHA-256. `true`/`false` пишутся словами — у банка это строки, и питоновский
`str(True)` («True») подпись ломает.
"""

import hashlib
import hmac
from collections.abc import Mapping
from typing import Any, Protocol
from uuid import UUID

import httpx

# Статусы Т-Банка, которые нас касаются. Остальные (`NEW`, `FORM_SHOWED`,
# `AUTHORIZING`…) означают «ещё в процессе»: платёж остаётся pending.
STATUS_CONFIRMED = "CONFIRMED"
STATUS_FAILED = frozenset({"REJECTED", "CANCELED", "DEADLINE_EXPIRED", "REVERSED"})


def _as_text(value: object) -> str:
    """Значение в том виде, в каком его подписывает банк."""
    if isinstance(value, bool):
        return "true" if value else "false"
    return str(value)


def make_token(payload: Mapping[str, Any], password: str) -> str:
    """Подпись запроса или уведомления.

    В подпись идут только корневые скалярные поля: вложенные объекты (`Receipt`,
    `DATA`) банк из неё исключает, и если их туда добавить, токен не сойдётся.
    """
    pairs: dict[str, str] = {
        key: _as_text(value)
        for key, value in payload.items()
        if key != "Token" and value is not None and not isinstance(value, dict | list)
    }
    pairs["Password"] = password
    joined = "".join(pairs[key] for key in sorted(pairs))
    return hashlib.sha256(joined.encode("utf-8")).hexdigest()


def notification_is_authentic(payload: Mapping[str, Any], password: str) -> bool:
    """Пришло ли уведомление действительно от банка.

    Без этой проверки любой, кто знает адрес вебхука, выдаёт себе доступ к курсу
    обычным POST-запросом.
    """
    received = payload.get("Token")
    if not isinstance(received, str):
        return False
    return hmac.compare_digest(received, make_token(payload, password))


class PaymentProvider(Protocol):
    """Платёжный провайдер. За Protocol стоят боевой Т-Банк и dev-заглушка."""

    async def start(
        self, *, payment_id: UUID, amount_rub: int, description: str, email: str | None
    ) -> tuple[str, str | None]:
        """Завести платёж и вернуть (id платежа у провайдера, ссылка на оплату).

        Ссылка `None` означает «платить никуда не надо»: так ведёт себя dev-заглушка.
        """
        ...


class TBankProvider:
    """Боевой провайдер: интернет-эквайринг Т-Банка."""

    def __init__(
        self,
        *,
        api_url: str,
        terminal_key: str,
        password: str,
        site_url: str,
        taxation: str = "",
        vat: str = "none",
    ) -> None:
        self._api_url = api_url.rstrip("/")
        self._terminal_key = terminal_key
        self._password = password
        self._site_url = site_url.rstrip("/")
        self._taxation = taxation
        self._vat = vat

    def _receipt(self, description: str, amount_kopecks: int, email: str | None) -> dict[str, Any]:
        """Чек по 54-ФЗ. Собирается, только если задана система налогообложения:
        у кого фискализация на стороне банка не подключена, лишний `Receipt`
        приводит к отказу в `Init`."""
        return {
            "Email": email,
            "Taxation": self._taxation,
            "Items": [
                {
                    "Name": description[:128],
                    "Price": amount_kopecks,
                    "Quantity": 1,
                    "Amount": amount_kopecks,
                    "Tax": self._vat,
                    "PaymentMethod": "full_payment",
                    "PaymentObject": "service",
                }
            ],
        }

    async def start(
        self, *, payment_id: UUID, amount_rub: int, description: str, email: str | None
    ) -> tuple[str, str | None]:
        """Метод `Init`: банк заводит платёж и отдаёт ссылку на свою форму оплаты."""
        amount_kopecks = amount_rub * 100
        payload: dict[str, Any] = {
            "TerminalKey": self._terminal_key,
            "Amount": amount_kopecks,
            # Номер заказа у нас — это id платежа: он уникален, и по нему же
            # находится строка, когда банк присылает уведомление.
            "OrderId": str(payment_id),
            "Description": description[:250],
            "PayType": "O",
            "NotificationURL": f"{self._site_url}/api/payments/notify",
            "SuccessURL": f"{self._site_url}/payment/{payment_id}",
            "FailURL": f"{self._site_url}/payment/{payment_id}",
        }
        payload["Token"] = make_token(payload, self._password)
        # Чек добавляем ПОСЛЕ подписи: вложенные объекты в неё не входят.
        if self._taxation:
            payload["Receipt"] = self._receipt(description, amount_kopecks, email)

        async with httpx.AsyncClient(timeout=20.0) as client:
            response = await client.post(f"{self._api_url}/Init", json=payload)
            response.raise_for_status()
            data: dict[str, Any] = response.json()

        if not data.get("Success"):
            # Отказ банка — это не сбой связи: причину видно, и её стоит показать.
            raise TBankRefused(
                str(data.get("Message") or "Банк отклонил платёж"),
                str(data.get("Details") or ""),
                str(data.get("ErrorCode") or ""),
            )
        return str(data["PaymentId"]), str(data["PaymentURL"])


class MockProvider:
    """Dev-заглушка: платёж «проходит» сразу, никуда не уводя.

    Нужна, чтобы локальный стек и тесты работали без терминала Т-Банка: ключей
    у разработчика может не быть вовсе, а покупка курса встречается на половине
    экранов.
    """

    async def start(
        self, *, payment_id: UUID, amount_rub: int, description: str, email: str | None
    ) -> tuple[str, str | None]:
        return f"mock-{payment_id}", None


class TBankRefused(Exception):
    """Банк принял запрос, но отказал (неверная сумма, терминал, чек и т.п.)."""

    def __init__(self, message: str, details: str, code: str) -> None:
        super().__init__(" ".join(part for part in (message, details) if part))
        self.code = code
