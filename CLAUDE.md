# CLAUDE.md — SFC

Контекст для Claude Code (и для коллег, кто тоже работает через Claude Code) в этом репозитории.
Держим файл в актуальном состоянии: меняешь поведение/конвенцию/команду запуска — поправь и здесь.

## Что это

**SFC** («Site For Courses») — образовательная платформа для подготовки к ЕГЭ по информатике.
Монорепо: **FastAPI-микросервисы + Next.js 14 фронтенды + общие Pydantic-схемы**. На запуске один
предмет (информатика), в каталоге несколько курсов.

> «SFC» — это **codename** проекта, НЕ визуальный бренд. На самих страницах названия/логотипа нет (намеренно).

## Раскладка

```
services/        FastAPI-микросервисы, слои: router → service → repository → model
  auth/          ✅ register / login / me / refresh (JWT)
  user, course, payment, access, notification/   заглушки (.gitkeep)
frontend/
  landing/       ✅ Next.js 14 App Router — лендинг (главная) + каталог курсов
  cabinet/       заглушка
shared/schemas/  пакет sfc-schemas — общие Pydantic-модели (единый контракт для всех сервисов)
deploy/          прод-compose + nginx-конфиг системного gateway сервера
docker-compose.yml         dev-инфра (ТОЛЬКО postgres + redis)
docker-compose.local.yml   полный сайт локально в Docker (см. ниже)
```

## Локальный запуск

### Весь сайт в Docker — быстрее всего «посмотреть ветку»

```bash
cp .env.example .env      # один раз; SECRET_KEY: python3 -c "import secrets;print(secrets.token_urlsafe(48))"
docker compose -f docker-compose.local.yml up -d --build
#   http://localhost:8088            лендинг
#   http://localhost:8088/api/docs   API сервиса auth
```

Один origin через nginx-gateway (как в проде): `/` → landing, `/api/` → auth (префикс срезается,
у auth `root_path=/api`). CORS нет. Порт — `SITE_PORT` в `.env` (дефолт 8080; на машине автора 8080
занят сторонним контейнером → 8088). Это **прод-сборка, hot-reload НЕТ** — после правок повторить
`up -d --build`. Логи: `docker compose -f docker-compose.local.yml logs -f auth landing`.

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
cd frontend/landing && npm install && npm run dev      # :3000, /api проксируется на 127.0.0.1:8080 в dev
```

## Конвенции

- **Python:** ruff + mypy (`strict`, без `Any`) — настройки в корневом `pyproject.toml`. Сервис строго по
  слоям `router → service → repository → model`. Общие схемы берём из `sfc_schemas`, локально не дублируем.
- **TypeScript/React:** Next.js 14 App Router, **CSS Modules** (НЕ Tailwind), prettier + eslint. Браузер
  ходит на один origin `/api` (`lib/api.ts`), токены в localStorage (`lib/auth-api.ts`).
- Один self-contained `.html`-макет на экран живёт ВНЕ репо (см. «Дизайн»).

## Дизайн-система

Палитра — один-в-один egesosite.ru; шрифт **Inter**; референсы **ШАД** + **Apple**. Токены — в
`frontend/landing/app/globals.css`:
`--green:#2F5A43 · --graphite:#18231D · --border:#EAEAEA · --radius-course:20px · --radius-pill:50px …`
Принципы: текст-герой, много воздуха, минимализм, тонкие 1px-линии, один абстрактный геом-акцент.
Избегать: 3D, иллюстраций, стоковых фото, скринов платформы, маркетингового шума.

Источник ТЗ и детальные спеки — **Confluence** (`sfcru.atlassian.net`, space «Техническая документация»);
HTML-макеты — папка `SOS/макеты страниц` на машине автора. **Перед версткой сверяться с актуальной спекой.**

## Грабли (легко наступить)

- **Футер — только на Главной.** Глобально его нет; рендерит `components/layout/SiteFooter.tsx` по
  `usePathname() === '/'`. «Контакты» в шапке ведут на `/#footer`. На остальных страницах футера быть не должно.
- **CSS Modules + `@keyframes`:** объявляй keyframes ВНУТРИ того же `*.module.css`, где стоит `animation`.
  css-loader скоупит имя анимации; глобальный `@keyframes` (в `globals.css`) с ним НЕ совпадёт → анимация
  молча не запустится. Так было сломано вращение hero-акцента.
- **Узор карточки курса:** у каждого курса стабильное поле `pattern: 'A'..'E'` (`lib/courses.ts`); по нему
  `CourseArt.tsx` детерминированно рисует дизер-узор (порт `genpat.py` из макетов). Тот же узор
  переиспользуется на будущей странице одного курса — не менять произвольно.
- **prettier pre-commit СЛОМАН:** `.prettierrc.json` объявляет `prettier-plugin-tailwindcss`, которого нет
  в зависимостях → хук падает на любом `frontend/*` файле, не дойдя до проверки. Пока не починено — коммить
  фронт через `SKIP=prettier git commit` (остальные хуки отрабатывают). Починка: либо
  `npm i -D prettier-plugin-tailwindcss` в `frontend/landing`, либо убрать плагин из `.prettierrc.json`
  (landing на CSS-модулях, Tailwind не используется).

## Статус

- ✅ Каркас + окружение, сервис `auth`, лендинг (главная + каталог курсов, состояния гость/без-курсов/с-курсами).
- ⏭️ Следующие сервисы (`user`, `course`, …) по форме `auth`; детальная страница одного курса; кабинет.
