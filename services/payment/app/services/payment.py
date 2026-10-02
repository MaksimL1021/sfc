"""Payment service — покупка курса через интернет-эквайринг Т-Банка.

Платёж перестал быть мгновенным. Порядок такой:

1. ученик нажимает «купить» → проверяем курс, заводим строку в статусе
   ``pending`` и просим у банка ссылку на оплату;
2. ученик платит на форме банка и возвращается к нам;
3. банк присылает уведомление на вебхук → проверяем подпись, отмечаем платёж
   оплаченным и ТОЛЬКО ТУТ выдаём доступ.

Доступ выдаётся по уведомлению, а не по возврату ученика на сайт: возврат — это
обычный редирект в браузере, его можно открыть руками, не заплатив ни рубля.

Без настроенного терминала (`provider_configured`) работает dev-заглушка: платёж
сразу оплачен и доступ выдаётся на месте, как было до провайдера. Иначе локальный
стек и тесты требовали бы боевых ключей.
"""

from datetime import date
from typing import Any
from uuid import UUID

import httpx

from app.core.config import Settings
from app.core.exceptions import (
    CourseNotFoundError,
    CourseNotPurchasableError,
    PaymentGatewayError,
    PaymentNotFoundError,
    PaymentRefusedError,
)
from app.models.payment import Payment
from app.repositories.payment import PaymentRepository
from app.services.access_client import AccessClient
from app.services.course_client import CourseClient, CourseNotFound
from app.services.tbank import (
    STATUS_CONFIRMED,
    STATUS_FAILED,
    PaymentProvider,
    TBankRefused,
    notification_is_authentic,
)
from sfc_schemas.access import AccessGrantRequest
from sfc_schemas.course import CourseStatus
from sfc_schemas.payment import PaymentCreate, PaymentKind, PaymentStatus


class PaymentService:
    """Business layer: завести платёж у провайдера, по уведомлению выдать доступ."""

    def __init__(
        self,
        repo: PaymentRepository,
        courses: CourseClient,
        access: AccessClient,
        provider: PaymentProvider,
        settings: Settings,
    ) -> None:
        self._repo = repo
        self._courses = courses
        self._access = access
        self._provider = provider
        self._settings = settings

    async def list_my_payments(self, user_id: UUID) -> list[Payment]:
        """Return the user's purchase history, newest first."""
        return list(await self._repo.list_for_user(user_id))

    async def get_my_payment(self, user_id: UUID, payment_id: UUID) -> Payment:
        """Один платёж пользователя: по нему экран возврата ждёт результат.

        Чужой платёж — те же 404, что и несуществующий: знать о его наличии
        посторонний не должен.
        """
        payment = await self._repo.get(payment_id)
        if payment is None or payment.user_id != user_id:
            raise PaymentNotFoundError()
        return payment

    async def start(
        self, user_id: UUID, email: str | None, data: PaymentCreate
    ) -> tuple[
        Payment,
        str | None,
    ]:
        """Завести платёж и вернуть (строка платежа, ссылка на оплату).

        Ссылка `None` означает, что платить никуда не надо: так ведёт себя
        dev-заглушка, и доступ выдан прямо здесь.
        """
        try:
            course = await self._courses.get_course(data.course_id)
        except CourseNotFound as exc:
            raise CourseNotFoundError() from exc
        except httpx.HTTPError as exc:
            raise PaymentGatewayError() from exc

        if course.status is not CourseStatus.OPEN:
            raise CourseNotPurchasableError("Course is not open for purchase")

        if data.kind is PaymentKind.INSTALLMENT and course.price_installment is None:
            raise CourseNotPurchasableError("This course has no monthly instalment")

        amount = (
            course.price_installment
            if data.kind is PaymentKind.INSTALLMENT and course.price_installment is not None
            else course.price_full
        )

        payment = await self._repo.create(
            user_id=user_id, course_id=course.id, amount=amount, kind=data.kind
        )

        description = (
            f"{course.title}: оплата за месяц"
            if data.kind is PaymentKind.INSTALLMENT
            else f"{course.title}: полный доступ"
        )
        try:
            provider_id, pay_url = await self._provider.start(
                payment_id=payment.id,
                amount_rub=amount,
                description=description,
                email=email,
            )
        except TBankRefused as exc:
            raise PaymentRefusedError(str(exc)) from exc
        except httpx.HTTPError as exc:
            raise PaymentGatewayError() from exc

        await self._repo.set_provider_id(payment, provider_id)

        # Заглушка: провайдера нет, платить негде — засчитываем сразу, как было
        # до подключения банка.
        if pay_url is None:
            await self._settle(payment, course_closes_at=course.closes_at)
            return payment, None

        return payment, pay_url

    async def handle_notification(self, payload: dict[str, Any]) -> None:
        """Уведомление банка об операции.

        Отвечать банку «OK» надо на любое уведомление, которое мы разобрали, —
        иначе он будет слать его повторно. Поэтому всё, что не меняет исход
        (чужой терминал, неизвестный заказ, промежуточный статус), тихо
        пропускаем; ошибкой считаем только неверную подпись.
        """
        if not notification_is_authentic(payload, self._settings.tbank_password):
            raise PaymentRefusedError("Подпись уведомления не сошлась")
        if payload.get("TerminalKey") != self._settings.tbank_terminal_key:
            return

        order_id = str(payload.get("OrderId") or "")
        try:
            payment = await self._repo.get(UUID(order_id))
        except ValueError:
            return
        if payment is None:
            return

        # Банк шлёт уведомление повторно, пока не получит «OK», а доступ у нас
        # продлевается на месяц за платёж: засчитать его дважды значит подарить
        # лишний месяц. Поэтому всё, что уже не pending, не трогаем.
        if payment.status is not PaymentStatus.PENDING:
            return

        status = str(payload.get("Status") or "")
        if status in STATUS_FAILED:
            await self._repo.mark_failed(payment)
            return
        if status != STATUS_CONFIRMED:
            return

        # Сумма в уведомлении приходит в копейках и должна сойтись с нашей:
        # иначе это не наш платёж, как бы он ни был подписан.
        if int(payload.get("Amount") or 0) != payment.amount * 100:
            await self._repo.mark_failed(payment)
            return

        try:
            course = await self._courses.get_course(payment.course_id)
        except (CourseNotFound, httpx.HTTPError) as exc:
            # Деньги уже списаны, поэтому «не смогли» тут значит «повторим»:
            # не отвечаем банку OK, и он пришлёт уведомление ещё раз.
            raise PaymentGatewayError() from exc

        await self._settle(payment, course_closes_at=course.closes_at)

    async def _settle(self, payment: Payment, *, course_closes_at: date) -> None:
        """Отметить оплату и выдать доступ. Падение выдачи откатывает и отметку
        (одна транзакция на запрос), так что оплаченного платежа без доступа не
        останется — банк пришлёт уведомление повторно."""
        await self._repo.mark_paid(payment)
        try:
            await self._access.grant(
                AccessGrantRequest(
                    user_id=payment.user_id,
                    course_id=payment.course_id,
                    kind=payment.kind,
                    closes_at=course_closes_at,
                )
            )
        except httpx.HTTPError as exc:
            raise PaymentGatewayError() from exc
