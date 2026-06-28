# SFC

Образовательная платформа для подготовки к ЕГЭ. Монорепо: FastAPI-микросервисы +
Next.js фронтенды, общие Pydantic-схемы.

## Раскладка

```
services/        FastAPI микросервисы
  auth/          регистрация, логин, JWT  (первый к реализации)
  user/          профили пользователей
  course/        курсы и материалы
  payment/       оплаты
  access/        доступы к контенту
  notification/  уведомления
frontend/
  landing/       публичный лендинг (Next.js 14, App Router)
  cabinet/       личный кабинет (Next.js 14, App Router)
shared/
  schemas/       пакет sfc-schemas — общие Pydantic-модели для всех сервисов
```

Каждый сервис строится по слоям: `router → service → repository → model`.

## Локальный запуск

```bash
# 1. Окружение (.env не коммитим)
cp .env.example .env

# 2. Инфраструктура: postgres + redis
docker compose up -d
docker compose ps          # обе должны быть healthy

# 3. Общие схемы (editable-установка в текущее окружение)
python -m pip install -e shared/schemas
python -c "from sfc_schemas import UserSchema, TokenPair; print('schemas ok')"
```

## Тулинг

```bash
# Линтеры/типы
pip install ruff mypy
ruff check . && ruff format --check . && mypy services shared

# Pre-commit (ставится один раз)
pip install pre-commit
pre-commit install
pre-commit run --all-files
```

- **Python**: ruff + mypy (`strict`, без `Any`) — настройки в корневом `pyproject.toml`.
- **TypeScript**: prettier на весь репо; ESLint добавляется per-app при скаффолде фронтендов.

## Статус

- ✅ Каркас + окружение (docker-compose, `sfc_schemas`, линтеры, pre-commit).
- ✅ Сервис `auth` — `/register`, `/login`, `/me`, `/refresh` (см. `services/auth/README.md`).
- ⏭️ Следующие сервисы (`user`, `course`, …) — по той же форме `api → services → repositories → models`.
