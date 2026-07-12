"""Client for T-Bank (Tinkoff) acquiring — creates SBP payments and reads their state.

Kept behind a Protocol so the payment service can be unit-tested with a fake. The
request signature (``Token``) and the notification check share one algorithm
(:func:`compute_token`): every scalar root-level param plus the terminal password,
keys sorted alphabetically, values concatenated, SHA-256 hex.
"""

import hashlib
from dataclasses import dataclass
from typing import Protocol

import httpx

from app.core.config import Settings

# T-Bank payment states that are terminal for us.
CONFIRMED = "CONFIRMED"
_FAILED_STATES = frozenset({"REJECTED", "DEADLINE_EXPIRED", "CANCELED", "AUTH_FAIL"})


def is_paid(state: str) -> bool:
    """True once the acquirer reports the SBP payment as settled."""
    return state == CONFIRMED


def is_failed(state: str) -> bool:
    """True once the acquirer reports the payment as terminally failed."""
    return state in _FAILED_STATES


def compute_token(params: dict[str, object], password: str) -> str:
    """Sign a request/notification the T-Bank way.

    Only scalar root-level params take part (nested objects like ``Receipt``/``DATA``
    and the ``Token`` field itself are excluded); the terminal ``Password`` is added,
    keys are sorted alphabetically, their string values concatenated and SHA-256'd.
    Booleans stringify to ``"true"``/``"false"`` (not ``1``/``0``).
    """
    pairs: dict[str, str] = {"Password": password}
    for key, value in params.items():
        if key == "Token" or value is None or isinstance(value, (dict, list)):
            continue
        pairs[key] = "true" if value is True else "false" if value is False else str(value)
    concatenated = "".join(pairs[key] for key in sorted(pairs))
    return hashlib.sha256(concatenated.encode()).hexdigest()


class TBankError(Exception):
    """Raised when the acquirer rejects a request (Success=false) or is unreachable."""


@dataclass(frozen=True)
class InitResult:
    """Outcome of an Init call: the acquirer's payment id and its hosted form URL."""

    provider_payment_id: str
    payment_url: str


@dataclass(frozen=True)
class QrResult:
    """A registered SBP QR: the SVG image plus the same-device deep link."""

    svg: str
    payload: str


class TBankClient(Protocol):
    """Creates an SBP payment, registers its QR and reads its state."""

    async def init(
        self, *, order_id: str, amount_kopecks: int, description: str
    ) -> InitResult:
        """Register a payment; returns the acquirer id + hosted form URL."""
        ...

    async def get_qr(self, provider_payment_id: str) -> QrResult:
        """Register/return the SBP QR (SVG image + deep-link payload)."""
        ...

    async def get_state(self, provider_payment_id: str) -> str:
        """Return the current acquirer payment state (e.g. ``CONFIRMED``)."""
        ...

    def verify_notification(self, params: dict[str, object]) -> bool:
        """True when a webhook's ``Token`` matches our recomputation."""
        ...


class HttpTBankClient:
    """Talks to the T-Bank acquiring API over HTTP with signed requests."""

    def __init__(self, settings: Settings) -> None:
        self._base_url = settings.tbank_api_url.rstrip("/")
        self._terminal_key = settings.tbank_terminal_key
        self._password = settings.tbank_password
        self._notification_url = f"{settings.webhook_base_url.rstrip('/')}/api/payments/notifications"
        self._return_url = f"{settings.public_base_url.rstrip('/')}/profile/payment"

    async def _post(self, method: str, params: dict[str, object]) -> dict[str, object]:
        body = {**params, "Token": compute_token(params, self._password)}
        try:
            async with httpx.AsyncClient(timeout=10.0) as client:
                response = await client.post(f"{self._base_url}/{method}", json=body)
            response.raise_for_status()
            data: dict[str, object] = response.json()
        except httpx.HTTPError as exc:
            raise TBankError(f"{method} unreachable") from exc
        if not data.get("Success", False):
            raise TBankError(f"{method} failed: {data.get('Message') or data.get('ErrorCode')}")
        return data

    async def init(
        self, *, order_id: str, amount_kopecks: int, description: str
    ) -> InitResult:
        data = await self._post(
            "Init",
            {
                "TerminalKey": self._terminal_key,
                "Amount": amount_kopecks,
                "OrderId": order_id,
                "Description": description,
                "NotificationURL": self._notification_url,
                "SuccessURL": self._return_url,
                "FailURL": self._return_url,
            },
        )
        return InitResult(
            provider_payment_id=str(data["PaymentId"]),
            payment_url=str(data.get("PaymentURL", "")),
        )

    async def _get_qr_data(self, provider_payment_id: str, data_type: str) -> str:
        data = await self._post(
            "GetQr",
            {
                "TerminalKey": self._terminal_key,
                "PaymentId": provider_payment_id,
                "DataType": data_type,
            },
        )
        return str(data.get("Data", ""))

    async def get_qr(self, provider_payment_id: str) -> QrResult:
        svg = await self._get_qr_data(provider_payment_id, "IMAGE")
        payload = await self._get_qr_data(provider_payment_id, "PAYLOAD")
        return QrResult(svg=svg, payload=payload)

    async def get_state(self, provider_payment_id: str) -> str:
        data = await self._post(
            "GetState",
            {"TerminalKey": self._terminal_key, "PaymentId": provider_payment_id},
        )
        return str(data.get("Status", ""))

    def verify_notification(self, params: dict[str, object]) -> bool:
        received = params.get("Token")
        return isinstance(received, str) and received == compute_token(params, self._password)
