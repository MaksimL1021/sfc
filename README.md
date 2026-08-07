# SFC

Образовательная платформа для подготовки к ЕГЭ по информатике. На запуске один предмет,
в каталоге несколько курсов.

Монорепо: **FastAPI-микросервисы + Next.js 14 фронтенды + общие Pydantic-схемы**. Всё
поднимается и тестируется локально (docker-compose или нативно с hot-reload).

> «SFC» — это codename проекта, а не визуальный бренд. На страницах названия и логотипа нет (намеренно).

## Что где лежит

```
services/            FastAPI-микросервисы. Каждый строится по слоям:
                       app/api/          router  — HTTP-эндпоинты, зависимости (deps.py)
                       app/services/     service — бизнес-логика, интеграции между сервисами
                       app/repositories/ repository — доступ к БД
                       app/models/       model   — SQLAlchemy-модели
                       app/core/         конфиг, JWT/секьюрити, redis, исключения
                       app/db/           engine + сессии
                       alembic/          миграции (у каждого сервиса свой alembic_version_*)
  auth/              регистрация / логин / me / refresh (JWT) + подтверждение email 6-значным кодом
  user/              профиль: имя, смена email с подтверждением по коду
  notification/      транзакционная почта по SMTP (dev = MailHog)
  course/            read-only каталог: цена, статус, дата закрытия; сид курсов
  access/            доступы: /access/me + внутренний /access/grant (продление, кап по closes_at)
  payment/           покупки + история (mock-оплата): POST /payments оркестрирует course + access

frontend/
  landing/           Next.js 14 App Router, CSS Modules (НЕ Tailwind) — весь публичный сайт:
                       app/               роуты: / , /courses , /about , /profile , /login ,
                                          /register , /verify , /forgot-password , /reset-password ,
                                          /learn , /reviews
                       components/        UI по разделам: home, courses, course, about, auth,
                                          profile, learn, reviews, common, layout
                       lib/               api.ts (один origin /api), auth-api / user-api /
                                          course-api / access-api / payment-api, хуки use-*,
                                          контент-данные (*-data.ts), генерация узоров CourseArt
                       globals.css        дизайн-токены (палитра, радиусы, шрифт Inter)
  cabinet/           личный кабинет — заглушка

shared/schemas/      пакет sfc-schemas — общие Pydantic-модели (единый контракт для всех сервисов):
                       user, token, course, access, payment, notification, common

nginx/local.conf     конфиг gateway для локального docker-стека (один origin, /api → сервисы)
docker-compose.yml         локальная инфра: ТОЛЬКО postgres + redis (для нативного запуска)
docker-compose.local.yml   весь сайт локально в Docker за одним nginx-gateway
```

Сервисы шарят один postgres (свои таблицы + свой `alembic_version_*`) и общий `SECRET_KEY`:
JWT валидируется локально в каждом сервисе. Оплата в dev — mock: `POST /api/payments` сразу
«оплачено» и выдаёт доступ через внутренний `access/grant` (`X-Internal-Token`).

## Локальный запуск

### Весь сайт в Docker — быстрее всего «посмотреть ветку»

```bash
cp .env.example .env      # один раз; SECRET_KEY: python3 -c "import secrets;print(secrets.token_urlsafe(48))"
docker compose -f docker-compose.local.yml up -d --build

#   http://localhost:8088            лендинг
#   http://localhost:8088/api/docs   API сервиса auth
#   http://localhost:8025            MailHog: инбокс писем подтверждения (реальная почта НЕ шлётся)
```

Один origin через nginx-gateway: `/` → landing, `/api/users/*` → user, `/api/courses` → course,
`/api/access` → access, `/api/payments` → payment, `/api/*` → auth. CORS нет. Порт — `SITE_PORT`
в `.env` (дефолт 8080; если занят — поставь 8088). Это прод-сборка образов, **hot-reload НЕТ** —
после правок повторить `up -d --build`.

Логи: `docker compose -f docker-compose.local.yml logs -f auth landing`.

### Бэкенд нативно (с hot-reload)

```bash
python -m venv .venv && source .venv/bin/activate
pip install -e shared/schemas -e "services/auth[dev]" ruff mypy pre-commit
docker compose up -d                                   # только postgres + redis
set -a; source .env; set +a
cd services/auth && alembic upgrade head && uvicorn app.main:app --reload   # :8000
```

### Фронтенд нативно (с hot-reload)

```bash
cd frontend/landing && npm install && npm run dev      # :3000, /api проксируется на 127.0.0.1:8080
```

## Тулинг

```bash
pip install ruff mypy pre-commit
ruff check . && ruff format --check . && mypy services shared   # Python: strict, без Any
pre-commit install && pre-commit run --all-files
```

- **Python**: ruff + mypy (`strict`, без `Any`) — настройки в корневом `pyproject.toml`. Общие
  схемы берём из `sfc_schemas`, локально не дублируем.
- **TypeScript/React**: Next.js 14 App Router, CSS Modules, prettier + eslint. Браузер ходит на
  один origin `/api` (`lib/api.ts`), токены в localStorage (`lib/auth-api.ts`).

## Статус

- ✅ Все шесть сервисов (`auth`, `user`, `notification`, `course`, `access`, `payment`) и лендинг:
  главная, каталог, страница курса, профиль, регистрация с подтверждением email, вход, восстановление
  пароля, покупки/продление (mock-оплата), раздел «Разбор» (`/learn`).
- ⏭️ Личный кабинет (`frontend/cabinet` — заглушка); реальный платёжный провайдер (контракт не меняется).
</content>
</invoke>
