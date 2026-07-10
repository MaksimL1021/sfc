# Notification service

Транзакционная почта SFC (подтверждение адреса при регистрации и смене email).
Слои: `api → services (templates + email)`. Своей БД нет. Схема запроса берётся из
`sfc_schemas.notification`, не дублируется здесь.

Другие сервисы (`auth`, `user`) не знают про SMTP: они шлют сюда типизированный
запрос, а рендер письма и доставка живут только тут.

## Эндпоинты

| Метод | Путь                         | Тело                      | Ответ            |
|-------|------------------------------|---------------------------|------------------|
| POST  | `/notifications/verify-email`| `VerifyEmailNotification` | `MessageResponse` (202) |
| GET   | `/health`                    | —                         | `{status: ok}`   |

## Почта в dev

По умолчанию SMTP смотрит на **MailHog** (`docker-compose.local.yml`): реальные
письма никуда не уходят, все сообщения видны в веб-инбоксе MailHog
(`http://localhost:8025`). Прод-настройки задаются переменными `SMTP_*` в `.env`.

## Запуск

```bash
pip install -e shared/schemas -e "services/notification[dev]"
uvicorn app.main:app --reload --port 8002   # docs: http://localhost:8002/docs
```

## Тесты

```bash
cd services/notification && pytest   # рендер шаблона + сервис + роут (без реального SMTP)
```
