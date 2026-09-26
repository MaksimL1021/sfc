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
  auth/          ✅ register / login / me / refresh (JWT) + подтверждение email 6-значным кодом (Redis)
  user/          ✅ профиль: имя, смена email с подтверждением
  notification/  ✅ транзакционная почта по SMTP (dev = MailHog)
  course/        ✅ read-only каталог (коммерция: цена/статус/дата закрытия), сид 3 курсов
  access/        ✅ доступы: /access/me + внутренний /access/grant (+1 мес, кап по closes_at)
  payment/       ✅ покупки+история (mock-оплата): POST /payments оркестрирует course+access
frontend/
  landing/       ✅ Next.js 14 App Router — лендинг (главная) + каталог курсов
  cabinet/       заглушка
shared/schemas/  пакет sfc-schemas — общие Pydantic-модели (единый контракт для всех сервисов)
nginx/local.conf конфиг gateway для локального docker-стека (один origin, /api → сервисы)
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
#   http://localhost:8025            MailHog: инбокс писем подтверждения (dev, реальная почта НЕ шлётся)
```

Gateway маршрутизирует по одному origin: `/api/users/*` → user, `/api/*` → auth,
`/` → landing. Регистрация создаёт неподтверждённого юзера и шлёт **6-значный код**
через notification; на экране регистрации вводишь код → аккаунт подтверждается,
автологин и редирект на главную. **Вход заблокирован до подтверждения** (запасной
экран ввода кода — `/verify`). Сброс пароля и смена email в профиле — тоже по
6-значному коду (коды одноразовые, живут в Redis по ключу на пользователя).
notification наружу через gateway НЕ проброшен: auth/user дёргают его напрямую по
docker-сети.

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
нельзя — этот список и есть способ держать нужные на виду. Источника два, и оба доступны БЕЗ
установки: кастомные скиллы автора (`~/.claude/skills`, 21 шт.) и скиллы, идущие бандлом с самим
Claude Code (`example-skills:*`, `document-skills:*`, `claude-md-management:*`, `feature-dev:*`,
`pr-review-toolkit:*`, `dataviz`, `artifact-design`, `artifact-capabilities`, `claude-api` +
встроенные команды). Ниже — весь доступный набор, отфильтрованный под наш стек.

**Фронт и вёрстка**

- `react-nextjs-development` — код на Next.js 14 App Router, RSC, TS; основной скилл фронта.
- `responsive-design` — адаптив: container queries, fluid-типографика, CSS Grid, mobile-first брейкпоинты.
- `design-taste-frontend` — anti-slop лендинги и редизайны, audit-first (наш лендинг — этот случай).
- `frontend-design` — визуальная дизайн-направленность при новой/переделанной UI.
- `css-animation-creator` — CSS-анимации, hover, transitions, loading (помни грабли `@keyframes`
  в CSS Modules — keyframes держим в том же `*.module.css`).
- `css-native` — чистый CSS, 12 принципов анимации; без JS-библиотек.
- `accessibility` — WCAG 2.2, клавиатура, скринридеры; прогнать перед сдачей экрана.
- `svg-illustration` — SVG-узоры/диаграммы (наши дизер-узоры `CourseArt` и геом-акцент — отсюда).
- `example-skills:webapp-testing` — Playwright: гоняем локальный фронт, скриншоты, логи браузера,
  проверка UI. Пара к `/run` (отдельного `/verify` в текущей сборке НЕТ). Помни: Safari-баг из
  «Граблей» (`morse.svg`) в headless-WebKit НЕ воспроизводится — визуальную регрессию по нему
  проверяй в живом Safari.

**Дизайн и макеты (Figma)**

- `figma-use` (+ `figma-create-new-file`) — ОБЯЗАТЕЛЬНЫЙ prerequisite перед любым `use_figma` /
  `create_new_file`.
- `figma-generate-design` — перенос страницы/секции код ↔ Figma.
- `figma-generate-library` — дизайн-система/токены/компоненты в Figma.
- `figma-code-connect` — маппинг Figma-компонентов на наши React-компоненты (`.figma.ts`).
- `figma-generate-diagram` / `figma-use-figjam` / `figma-use-slides` — диаграммы, FigJam, Slides.
- `artifact-design` (+ `artifact-capabilities`) — гайд по дизайну claude.ai-артефактов и их
  рантайм-возможностям; если нужно показать макет/анализ страницей на claude.ai. Боевые макеты —
  по-прежнему self-contained `.html` вне репо.

  Спеки и ТЗ — всё равно в Confluence (Atlassian MCP), макеты — в `SOS/макеты страниц`.

**Документы, данные, контент** (в сессии, ставить не надо)

- `document-skills:docx` / `:pdf` / `:xlsx` / `:pptx` — читать/делать Word / PDF / Excel / PowerPoint
  (выгрузки спек, отчёты, таблицы). ТЗ живёт в Confluence — используем редко, точечно.
- `dataviz` — графики/дашборды/KPI; пригодится, когда появятся прогресс и аналитика ученика.
- `example-skills:doc-coauthoring` — со-написание доков/спек/ADR; как раз чтобы завести
  `CONTEXT.md` + `docs/adr/`, которых требует `improve-codebase-architecture`.
- `ege-probability-statistics` / `math-olympiad:math-olympiad` — доменно-контентные (составить/
  проверить задачи ЕГЭ по теорверу-статистике и олимпиадные). Наш предмет на запуске — информатика,
  так что это про будущий контент/смежные предметы, не про текущий код. Держим на виду точечно.

**Архитектура и утилиты**

- `improve-codebase-architecture` — поиск точек рефакторинга (нужны `CONTEXT.md` + `docs/adr/`).
- `feature-dev:feature-dev` — управляемая разработка фичи с упором на понимание кодовой базы и
  архитектуру; пара к нашим слоям и PR-флоу.
- `claude-md-management:revise-claude-md` / `:claude-md-improver` — обновить/проаудировать ЭТОТ
  файл по итогам сессии (держим секции «Скиллы»/«Статус»/«Грабли» в актуальном состоянии).
- `find-skills` — найти/поставить новый скилл, когда нужного нет.
- `example-skills:skill-creator` — собрать свой скилл, если нужного нет: например, отдельный
  бэкенд-скилл под наши FastAPI-слои (сейчас его нет — см. ниже).
- `example-skills:mcp-builder` — если понадобится свой MCP-сервер (сейчас используем чужой,
  Atlassian). Пока не требуется.
- Встроенные команды (доступны всегда):
  - `/code-review` (`code-review:code-review`) — ревью рабочего диффа; `pr-review-toolkit:review-pr`
    и `/review` — комплексное ревью GitHub-PR (у нас PR-флоу, один remote `origin` =
    `MaksimL1021/sfc`, PR открываем туда, base `main`); `/simplify`, `/security-review` —
    чистка и безопасность. `/code-review ultra [PR#]` — многоагентное облачное ревью ветки/PR
    (запускает только человек, платно; Claude сам его дёрнуть не может).
  - `/run` — поднять приложение и убедиться, что правка работает вживую.
  - `/init` — (пере)генерация этого CLAUDE.md.
  - `/loop`, `/schedule` — повтор задачи по интервалу / cron-агенты.
  - `/update-config` — правки `settings.json`, хуки, permissions; `/fewer-permission-prompts` —
    срезать частые permission-запросы; `/keybindings-help` — хоткеи.

**Сабагенты (Agent tool)** — отдельный от скиллов механизм: подзадача уходит в агента со своим
контекстом. Запускать ТОЛЬКО когда явно попросили (каждый агент стартует «с холода» и заново
вычитывает репо — это дорого). Доступны:

- `Explore` — широкий поиск по репо, когда нужен вывод, а не дампы файлов; `Plan` — план реализации.
- `general-purpose` / `claude` — многошаговые задачи, не попавшие в специализированные.
- `feature-dev:code-explorer` / `:code-architect` / `:code-reviewer` — разобрать существующую фичу,
  спроектировать новую, отревьюить (пара к скиллу `feature-dev:feature-dev`).
- `pr-review-toolkit:code-reviewer` / `:code-simplifier` / `:comment-analyzer` / `:pr-test-analyzer` /
  `:silent-failure-hunter` / `:type-design-analyzer` — узкие ревью-агенты под PR-флоу.
- `claude-code-guide` — вопросы про сам Claude Code / Agent SDK / Claude API;
  `statusline-setup` — настройка статус-строки.

**MCP-серверы** (подключены на уровне клиента, ставить не надо)

- **Atlassian (Rovo)** — Confluence `sfcru.atlassian.net`, space «Техническая документация»:
  читать/править спеки (`getConfluencePage`, `updateConfluencePage`, `searchConfluenceUsingCql`),
  плюс Jira. Это **источник истины по ТЗ** — перед версткой сверяться отсюда.
- **Playwright** (`mcp__plugin_playwright_playwright__*`) — живой браузер: навигация, снапшоты,
  скриншоты, консоль, сеть. Быстрый способ проверить экран на `http://localhost:8088` без сборки
  тест-раннера. Пара к `example-skills:webapp-testing`.

**Не подключать в этом проекте**

- `tailwind-css` — у нас CSS Modules, НЕ Tailwind (см. «Конвенции» и грабли про prettier-плагин).
- `example-skills:web-artifacts-builder` — React + Tailwind + shadcn, конфликтует с нашим
  CSS-Modules-стеком (и это про claude.ai-артефакты, не про репо).
- `figma-swiftui` — нет iOS/Swift.
- `example-skills:brand-guidelines` — бренд Anthropic; у нас своя дизайн-система (egesosite.ru /
  ШАД), а «SFC» намеренно без визуального бренда.
- `example-skills:theme-factory` — темы для артефактов/слайдов, к сайту не про.
- `example-skills:canvas-design` / `:algorithmic-art` / `:slack-gif-creator` — постеры и PNG-арт,
  генеративка p5.js, Slack-гифки; наши узоры делает `svg-illustration` + `CourseArt`.
- `example-skills:internal-comms` — внутренние коммуникации компании, не про этот репо.
- `claude-api` — справочник по Claude API; нужен, только если добавим AI-фичи (автопроверка и
  т.п.). Пока нет.

Бэкенд (FastAPI/Python) отдельного скилла не имеет — работаем по «Конвенциям» (слои `router →
service → repository → model`, ruff + mypy, схемы из `sfc_schemas`). Если понадобится — можно
собрать свой через `example-skills:skill-creator`.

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

- **Контент — общий бакет Yandex, не локальный сид.** Картинки задач лежат в общем
  Yandex Object Storage (`sfccontent`, `S3_*` в `.env`), а не в локальном MinIO — у всех
  разработчиков контент один и тот же. MinIO спрятан за профилем `local-storage`
  (`docker compose … --profile local-storage up -d minio`) и нужен только для офлайна.
  Записи `content_tasks` (номер/грань/ответ/текст) едут рядом с картинками: JSONL-объект
  `_seed/content_tasks.jsonl` в том же бакете. content на старте импортирует его, ЕСЛИ таблица
  пуста (`python -m app.seed_content`); автор после правок таблицы обновляет сид
  `docker exec sfc-local-content python -m app.seed_content --dump`. Ответы в git НЕ кладём
  (потому сид в приватном бакете, не в репо). Другу нужен только read-only `S3_*` в `.env` —
  задачи и картинки поднимутся сами на `up`.
- **Футер — только на Главной.** Глобально его нет; рендерит `components/layout/SiteFooter.tsx` по
  `usePathname() === '/'`. На остальных страницах футера быть не должно. Бывший пункт шапки
  «Контакты» (`/#footer`) заменён на «О себе» → `/about`.
- **`/about` — монолитный экран без прокрутки.** Один компонент `AboutDial` (слева фото-слот, справа
  интерактивный «полукруг» заголовков; наведение/фокус меняет тему, показывает текст + свой визуал).
  Высота жёстко задана `height: calc(100dvh - 75px)` (74px шапка + 1px бордер + 1px запас) и
  `overflow:hidden` — при правках следи, чтобы контент не переставал влезать (проверяй короткие
  экраны). Данные и TODO (фото, вуз, баллы) — в `components/about/aboutData.ts`.
- **401 чинит сам API-клиент, экраны его НЕ ловят.** `lib/api.ts` на 401 один раз
  переподписывается по refresh (один обмен на всё приложение) и повторяет запрос. Поэтому в
  хуках не надо ни дублировать обновление токена, ни дёргать `/auth/refresh` руками. Токены
  стираются ТОЛЬКО когда сервер сказал 401/403 (в `api.ts` и в `loadCurrentUser`): чистка на
  любой сбой разлогинивала при оборванном на навигации `/auth/me`. Экран, который умеет
  «грузится», обязан уметь и «не загрузилось»: у `useNumberContent` есть `error` + `reload`,
  и `NumberScreen` их показывает, иначе страница висит в «Загрузка…» вечно (так и ловился
  «номер 2 бесконечно грузится»).
- **Загрузка, привязанная к сессии, идёт через ключ `курс:токен`.** `CourseProgressProvider`,
  `AnnouncementsProvider` и `useCourseSkeleton` перезапускают эффект на каждое изменение
  сессии (`user`, `loading`), поэтому запрос дедуплицируется отметкой `loadedKey`/in-flight
  картой. Сверять «не устарел ли ответ» нужно ЭТИМ ключом, а не флагом `active` из замыкания
  эффекта: пропущенный повторный запуск снимал флаг у живого запроса, и `ready` не
  выставлялся никогда (экран оставался в aria-busy).
- **Пустое состояние экрана поправляй в рендере, а не эффектом.** «Избранное» держало
  открытую вкладку в localStorage и сбрасывало её на «Все» из `useEffect`, если номер
  опустел. Эффект отрабатывает ПОСЛЕ отрисовки, поэтому кадр с «Нет избранных задач»
  успевал показаться, и экран мигал пустым. Правильный расклад: вычислить
  `activeTab` (и вообще любое «чем на самом деле рисуем») прямо в рендере, а эффектом
  только сохранять поправку. Запомненные значения из localStorage читай ленивым
  инициализатором `useState`, иначе первый кадр всегда «по умолчанию» (экраны /learn
  клиентские, их монтирует LearnGate, расхождения с сервером нет).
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

- ✅ Каркас + окружение, сервис `auth`, лендинг: главная, каталог (плоский грид), детальная страница
  курса `/courses/[id]`. Состояние доступа на карточке/странице — по реальным покупкам (dev-тумблер
  `StateToggle` удалён).
- ✅ Регистрация с подтверждением email 6-значным кодом (auth + notification + MailHog), профиль в
  `user`-сервисе: редактирование имени и смена email через код на новый адрес (подтверждается инлайн
  в профиле, эндпоинт `POST /users/me/email/confirm`); пароль в профиле не показывается.
  Восстановление пароля: `/auth/forgot-password` + `/auth/reset-password` (6-значный код в Redis,
  письмо через notification). Все формы ввода пароля с «глазком» (`components/auth/PasswordField.tsx`).
  Фронт: экран ввода кода при регистрации → автологин → главная, страницы `/verify` (запасной ввод
  кода), `/forgot-password`, `/reset-password`, инлайн-редактирование в «Личных данных».
- ✅ Система покупок курсов: сервисы `course` + `access` + `payment` (по форме `auth`; общий postgres,
  свои `alembic_version_*`; JWT валидируется локально общим `secret_key`). Флагман «под ключ» —
  помесячная оплата с продлением (+1 мес за платёж, кап по `closes_at`), остальные — разовый платёж
  (доступ до `closes_at`). Оплата — **mock (dev)**: `POST /api/payments` сразу «оплачено» и выдаёт
  доступ (`payment` дёргает `course` за ценой и внутренний `access/grant` по `X-Internal-Token`;
  реальный провайдер — позже, контракт не меняется, `INTERNAL_TOKEN` в `.env`). Фронт: коммерция из
  `course`-API + владение из `access`-API собираются в `Course` (`lib/use-courses`), покупка/продление
  через `lib/use-purchase`; профиль «Оплата и доступ» и «История покупок» — на реальных данных.
- ✅ Админка, первый срез: **объявления курса**. Таблица `content_announcements` в сервисе
  `content` (миграция 0008), эндпоинты `GET/POST/PATCH/DELETE /api/content/announcements`.
  Чтение — по активному доступу к курсу, запись — по роли: `EDITOR_ROLES = admin | teacher`
  (помощник = `teacher`), роль берётся из access-токена, похода в auth нет. **Удаление — только
  админ** (`require_admin`): помощник пишет и правит, но не убирает из ленты прочитанное;
  на фронте кнопка «Удалить» прячется по `isAdmin`. При публикации курс проверяется в
  каталоге (`COURSE_URL` → сервис `course`), иначе опечатка в id клала объявление в никуда.
  Редакторы проходят
  и гейт доступа к контенту (`require_course_access`), чтобы не «покупать» свой курс. Фронт:
  форма живёт прямо в ленте `/learn/<курс>/announcements` (та же карточка, что и объявление),
  лента грузится один раз в `AnnouncementsProvider` (`lib/announcements.tsx`) и делится с
  шапкой (кружок непрочитанного). Моки `ANNOUNCEMENTS` из `lib/announcements-data.ts` удалены:
  лента теперь настоящая, пустая до первой записи. id объявления не меняется при правке —
  по нему стоят отметки «прочитано» в прогрессе.
- ✅ Админка, правка задач: ответ и приложенный файл. `PATCH /api/content/tasks/answer`
  (пустая строка стирает ответ) и `PUT /api/content/tasks/file` (multipart, слоты «А»/«Б»,
  разрешены .txt/.csv/.xls/.xlsx/.ods до 15 МБ; ключ объекта строится из самой задачи, как в
  `app.import_files`, старый объект при смене расширения удаляется). id задачи — это ключ в
  бакете со слэшами и кириллицей, поэтому едет в теле или форме, НЕ в пути. Права как у
  объявлений: пишет редактор, удаляет админ. На фронте — полоса `TaskAdminPanel` под карточкой
  задачи. **Лимит загрузки задаёт nginx:** в `/api/content` стоит `client_max_body_size 20m`,
  без него шлюз резал файлы больше 1 МБ своей HTML-страницей 413, не доходя до сервиса.
- ✅ Админка, добавление задач в NEW: `POST /api/content/numbers/{номер}/tasks` (multipart:
  блок, условие картинкой ИЛИ текстом, необязательные иллюстрация и ответ). Подномер берётся
  следующий свободный в блоке, id строится как при импорте с Диска
  (`numbers/<номер>/<блок>/<подномер>.png`, всегда .png — это ключ картинки условия, даже
  когда условие текстом и объекта в бакете нет). Форма (`NewTaskForm`) берёт шаблон из самого
  номера: `numberTemplate()` считает, чего в номере больше — скриншотов или текстов — и
  заранее ставит переключатель; превью markdown рендерится тем же `condText`, что и карточка
  ученика. Добавлять можно ТОЛЬКО в NEW: остальные грани приезжают из выгрузки.
- ✅ Админка, варианты: витрина переехала из кода фронта в базу. Таблица `content_variants`
  (миграция 0009) + сид `app/data/variants_seed.json` (75 вариантов из бывших
  `lib/variants-2025-26.ts` и `lib/variants-data.ts`, оба файла удалены), запускается на старте
  контейнера и НЕ трогает непустую таблицу. `GET/POST/PATCH/DELETE /api/content/variants`,
  права как везде: пишет редактор, удаляет админ. `id` варианта — слаг маршрута И ключ отметки
  «решено», поэтому при правке не меняется. Таймкоды пустые = разбора нет (в базе NULL, схема
  отдаёт `[]`). Страница варианта стала полностью клиентской: серверный `notFound()` по имени
  убран, потому что витрина платная и серверу без токена ученика недоступна.
- ✅ Админка, экран «дыр»: `GET /api/content/tasks/without-answer` (только редактору) отдаёт все
  задачи без ответа в ЕГЭ-порядке, а кнопка «Задачи без ответа» над сеткой номеров открывает их
  очередью: условие + поле ответа + «Сохранить и дальше». Сейчас дыр 109: №25 (77) и №27 (31)
  целиком плюс одна в №13 — у них табличный ответ, он не кодируется в имени файла выгрузки, а
  исходники ответов есть только у автора (`tools/content_migration/out/answers_needed.csv` —
  пустой лист под заполнение). Остальные сверки базы с бакетом чистые: нет задач без грани, без
  условия, с битыми ссылками на иллюстрации и файлы.
- ⏭️ Админка дальше: задачи (замена `docker exec` + CLI-скриптов `import_*`/`renumber`/
  `delete_number`), видео (таблицы нет вовсе, плеер на экранах пока заглушка), пользователи и
  доступы, потом редакторский контент, который всё ещё лежит в TS (`variants-2025-26.ts`,
  `plan-data.ts`, `info-blocks.ts`). Роль выдаётся руками в БД: эндпоинта смены роли нет.
- ⏭️ Кабинет («Перейти»/«Продолжить» пока `#`); реальный платёжный провайдер; смена пароля из
  профиля в залогиненном состоянии (пока не запрошена).
- ✅ Прод-деплой на один VPS восстановлен: корневой `docker-compose.prod.yml` (все 8 сервисов +
  postgres + redis + MinIO + landing + nginx-gateway на :80, container-gateway, НЕ системный nginx),
  `.env.prod.example`, ранбук `deploy/README.md`, `deploy/sync-content.sh` (миграция картинок
  Yandex→MinIO через `mc mirror`). Картинки живут в MinIO сервера (пейволл на подписанных S3-ссылках,
  код `content` не менялся); `S3_ENDPOINT` = `http://<IP>:9000` (браузер открывает подписанные ссылки).
  Пока по голому IP без домена/HTTPS (пароли по HTTP) — домен+Certbot добавляем позже (см. README).
- ✅ Автодеплой: `.github/workflows/deploy.yml` при каждом пуше в `main` по ssh сам гонит
  `git fetch && reset --hard origin/main` + `docker compose up -d --build` на сервере
  (`/root/sfc` — настоящий git clone, тянет репозиторий отдельным read-only deploy key) и
  ждёт 200 с `localhost/`. Секреты — `DEPLOY_HOST`/`DEPLOY_USER`/`DEPLOY_SSH_KEY` в Settings →
  Secrets → Actions (ключ для входа CI на сервер отдельный от личного `sfc_xorek`, можно
  отозвать независимо). `.env` на сервере не в git (секреты) — прописан руками один раз,
  автодеплой его не трогает; менять переменные окружения на проде по-прежнему нужно руками.
