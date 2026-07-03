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

## Скиллы (Claude Code)

Скиллы вызываются автоматически под задачу или вручную через `/<имя>`. «Включить» их насовсем
нельзя — этот список и есть способ держать нужные на виду. Ниже — те, что установлены у автора
(`~/.claude/skills`) и реально использовались при макетах/лендинге, отфильтрованные под наш стек.

**Фронт и вёрстка**

- `react-nextjs-development` — код на Next.js 14 App Router, RSC, TS; основной скилл фронта.
- `design-taste-frontend` — anti-slop лендинги и редизайны, audit-first (наш лендинг — этот случай).
- `frontend-design` — визуальная дизайн-направленность при новой/переделанной UI.
- `css-animation-creator` — CSS-анимации, hover, transitions, loading (помни грабли `@keyframes`
  в CSS Modules — keyframes держим в том же `*.module.css`).
- `css-native` — чистый CSS, 12 принципов анимации; без JS-библиотек.
- `accessibility` — WCAG 2.2, клавиатура, скринридеры; прогнать перед сдачей экрана.
- `svg-illustration` — SVG-узоры/диаграммы (наши дизер-узоры `CourseArt` и геом-акцент — отсюда).

**Дизайн и макеты (Figma)**

- `figma-use` (+ `figma-create-new-file`) — ОБЯЗАТЕЛЬНЫЙ prerequisite перед любым `use_figma` /
  `create_new_file`.
- `figma-generate-design` — перенос страницы/секции код ↔ Figma.
- `figma-generate-library` — дизайн-система/токены/компоненты в Figma.
- `figma-code-connect` — маппинг Figma-компонентов на наши React-компоненты (`.figma.ts`).
- `figma-generate-diagram` / `figma-use-figjam` / `figma-use-slides` — диаграммы, FigJam, Slides.

  Спеки и ТЗ — всё равно в Confluence (Atlassian MCP), макеты — в `SOS/макеты страниц`.

**Архитектура и утилиты**

- `improve-codebase-architecture` — поиск точек рефакторинга (нужны `CONTEXT.md` + `docs/adr/`).
- `find-skills` — найти/поставить новый скилл, когда нужного нет.
- Встроенные команды (доступны всегда): `/code-review`, `/simplify`, `/verify`, `/run`,
  `/security-review`, `/init`.

**Не подключать в этом проекте**

- `tailwind-css` — у нас CSS Modules, НЕ Tailwind (см. «Конвенции» и грабли про prettier-плагин).
- `figma-swiftui` — нет iOS/Swift.

Бэкенд (FastAPI/Python) отдельного скилла не имеет — работаем по «Конвенциям» (слои `router →
service → repository → model`, ruff + mypy, схемы из `sfc_schemas`).

## Дизайн-система

Палитра — один-в-один egesosite.ru; шрифт **Inter**; референс — **ШАД**. Токены — в
`frontend/landing/app/globals.css`:
`--green:#2F5A43 · --graphite:#18231D · --border:#EAEAEA · --radius-course:20px · --radius-pill:50px …`
Принципы: текст-герой, много воздуха, минимализм, тонкие 1px-линии, один абстрактный геом-акцент.
Избегать: 3D, иллюстраций, стоковых фото, скринов платформы, маркетингового шума.

**Копирайт — без длинного тире.** В текстах сайта НЕ используем длинное тире (`—`); заменяем
двоеточием, запятой, скобками или разбивкой на отдельные предложения. Требование автора, действует
и в новых чатах. (Это переопределяет более раннюю заметку про «русское тире не запрещено».)

Источник ТЗ и детальные спеки — **Confluence** (`sfcru.atlassian.net`, space «Техническая документация»);
HTML-макеты — папка `SOS/макеты страниц` на машине автора. **Перед версткой сверяться с актуальной спекой.**

## Грабли (легко наступить)

- **Футер — только на Главной.** Глобально его нет; рендерит `components/layout/SiteFooter.tsx` по
  `usePathname() === '/'`. На остальных страницах футера быть не должно. Бывший пункт шапки
  «Контакты» (`/#footer`) заменён на «О себе» → `/about`.
- **`/about` — монолитный экран без прокрутки.** Один компонент `AboutDial` (слева фото-слот, справа
  интерактивный «полукруг» заголовков; наведение/фокус меняет тему, показывает текст + свой визуал).
  Высота жёстко задана `height: calc(100dvh - 75px)` (74px шапка + 1px бордер + 1px запас) и
  `overflow:hidden` — при правках следи, чтобы контент не переставал влезать (проверяй короткие
  экраны). Данные и TODO (фото, вуз, баллы) — в `components/about/aboutData.ts`.
- **CSS Modules + `@keyframes`:** объявляй keyframes ВНУТРИ того же `*.module.css`, где стоит `animation`.
  css-loader скоупит имя анимации; глобальный `@keyframes` (в `globals.css`) с ним НЕ совпадёт → анимация
  молча не запустится. Так было сломано вращение hero-акцента.
- **SVG-as-`<img>` с большим `viewBox` в `stretch`-ячейке grid (Safari ≠ Chromium).** У `morse.svg`
  только `viewBox="0 0 24 900"` без `width`/`height`. Chromium/Яндекс intrinsic-высоту такого SVG НЕ
  учитывают → высоту строки задаёт соседний контент (список шагов). Shipping-Safari берёт высоту из
  viewBox (900) и **раздувает строку по вертикали** → блок «Как проходит обучение» уезжал в пустые
  отступы (в headless-WebKit/Playwright НЕ воспроизводится — там trunk-фикс). Лечение: SVG-`<img>`
  делаем `position:absolute; inset:0` (вне потока → не влияет на размер строки) + `object-fit:contain`,
  а его колонке задаём фикс. ширину (иначе `auto`-колонка без in-flow-контента схлопнется в 0).
  Так починен `HowSection`.
- **Узор карточки курса:** у каждого курса стабильное поле `pattern: 'A'..'E'` (`lib/courses.ts`); по нему
  `CourseArt.tsx` детерминированно рисует дизер-узор (порт `genpat.py` из макетов). Тот же узор
  переиспользуется на будущей странице одного курса — не менять произвольно.
- **prettier pre-commit.** Работает «из коробки» (`pre-commit run prettier --all-files` → Passed). В
  `.prettierrc.json` НЕ держим `prettier-plugin-tailwindcss` — landing на CSS-модулях, плагина нет в
  зависимостях, и его наличие в конфиге роняло хук. Добавишь Tailwind — верни плагин И в `devDependencies`
  `frontend/landing`, И в `additional_dependencies` prettier-хука в `.pre-commit-config.yaml`.

## Статус

- ✅ Каркас + окружение, сервис `auth`, лендинг: главная, каталог с секциями «Мои»/«Все» по спеке от 02.07
  (гость/без покупок — плоский грид; владелец — доступ активен/истёк, dev-превью в `StateToggle`),
  детальная страница курса `/courses/[id]`.
- ⏭️ Следующие сервисы (`user`, `course`, …) по форме `auth`; кабинет; реальная оплата (все «Купить» — `#`).
