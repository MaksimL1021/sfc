# Deploy — SFC на одном сервере

Весь сайт крутится на одном VPS в контейнерах за nginx-gateway на порту 80:

```
http://<SERVER_IP>/          -> landing (Next.js)
http://<SERVER_IP>/api/...   -> микросервисы (auth/user/course/access/payment/progress/content)
http://<SERVER_IP>:9000/...  -> MinIO: картинки задач (браузер открывает подписанные ссылки)
```

Стек описан в корневом `docker-compose.prod.yml`. Внутри сервисы остаются
микросервисами, gateway сшивает их в один origin для браузера (без CORS).

> Без домена и HTTPS: сайт на голом IP по HTTP. Пароли ходят в открытую, поэтому
> до реальных пользователей подключи домен + Certbot (раздел «Домен + HTTPS»).

---

## 0. Что нужно заранее

- VPS: Ubuntu 24.04 LTS, 2 vCPU / 4 ГБ RAM / 80+ ГБ диск.
- SSH-доступ (ключ).
- (Опц.) SMTP-креды для реальной почты (например, Gmail App Password).

## 1. Подготовка сервера (один раз)

Зайти по SSH и поставить Docker + firewall:

```bash
# Docker Engine + compose plugin
curl -fsSL https://get.docker.com | sh
sudo usermod -aG docker "$USER"    # затем перелогиниться, чтобы docker без sudo

# Firewall: SSH + сайт(80) + MinIO(9000). Всё остальное закрыто.
sudo ufw allow OpenSSH
sudo ufw allow 80/tcp
sudo ufw allow 9000/tcp
sudo ufw --force enable
```

Забрать код:

```bash
git clone https://github.com/MaksimL1021/sfc.git ~/sfc
cd ~/sfc
```

## 2. Настроить `.env`

```bash
cp .env.prod.example .env
nano .env
```

Обязательно заполнить:

- `POSTGRES_PASSWORD` — сильный пароль суперюзера БД (им ходят бэкапы и psql,
  но НЕ сервисы).
- `APP_DB_PASSWORD` и `DATABASE_URL` — пароль роли `sfc_app`, под которой
  работают сервисы, и строка подключения с ним. На чистом кластере роль
  заводится сама при первом старте постгреса.
- `SECRET_KEY`, `INTERNAL_TOKEN` — сгенерировать:
  `python3 -c "import secrets; print(secrets.token_urlsafe(48))"`
- `S3_ACCESS_KEY` / `S3_SECRET_KEY` — креды MinIO (любые сильные строки; ими же
  content подписывает ссылки).
- `S3_ENDPOINT` — `http://<SERVER_IP>:9000` (реальный публичный IP сервера!).
- `MAIL_SMTP_*` — если нужна реальная почта подтверждения (иначе коды не дойдут).

## 3. Поднять стек

```bash
docker compose -f docker-compose.prod.yml up -d --build
```

Первый билд идёт несколько минут (8 сервисов + landing). Проверить статус:

```bash
docker compose -f docker-compose.prod.yml ps
```

## 4. Контент в MinIO

MinIO сервера — **единственный источник истины по контенту**: картинки задач,
приложенные файлы и слепок контента в `_seed/`. Разработчики наливают себе копию
(`python -m app.sync_local` в локальном стеке), обратного направления нет.

На чистом сервере MinIO поднимается пустым. Залить контент можно только из живой
копии: с другого сервера или из локального MinIO разработчика, тем же `mc mirror`.
После заливки пересеять таблицы (сид применяется только к пустым):

```bash
docker compose -f docker-compose.prod.yml exec content python -m app.seed_content
docker compose -f docker-compose.prod.yml exec content python -m app.seed_blocks
docker compose -f docker-compose.prod.yml exec content python -m app.seed_variants
```

### Слепок для разработчиков

Контент правится на проде: задачи приезжают выгрузкой, названия работ и варианты
из админки. Чтобы у разработчиков на машинах было ровно то же, слепок в бакете
обновляет контейнер `seeds-dump` — сам, раз в сутки (`SEED_DUMP_INTERVAL` в
`.env`, если нужен другой период). Разработчик подхватывает его на подъёме стека.

Руками, если нужно прямо сейчас:

```bash
docker compose -f docker-compose.prod.yml exec content python -m app.dump_seeds
docker compose -f docker-compose.prod.yml logs seeds-dump   # что и когда выгружалось
```

Выгружаются три таблицы: задачи, названия работ, витрина вариантов. Видео,
объявления, пользователи и покупки туда НЕ едут: видео это десятки гигабайт,
остальное — живые данные учеников, а не структура курса. Команда только читает
базу и пишет три объекта в бакет, на работающий сайт не влияет.

## 5. Проверить

```bash
curl -s -o /dev/null -w '%{http_code}\n' http://127.0.0.1/            # landing -> 200
curl -s -o /dev/null -w '%{http_code}\n' http://127.0.0.1/api/docs    # auth API -> 200
curl -s -o /dev/null -w '%{http_code}\n' http://127.0.0.1/api/courses # каталог -> 200
```

Открыть в браузере `http://<SERVER_IP>/`, зарегистрироваться, зайти в курс,
убедиться, что картинки задач грузятся (значит MinIO + подписанные ссылки ок).

---

## 6. Оплата: подключить терминал Т-Банка

Пока ключей в `.env` нет, покупка работает заглушкой: платёж сразу «оплачен» и
доступ выдаётся без денег. На проде это надо закрыть.

1. В личном кабинете Т-Банка (терминал → «Интеграция») взять `TerminalKey` и
   пароль. Для проб там же выдают **тестовый** терминал: деньги по нему не
   списываются, а поток ровно такой же.
2. Прописать в `.env` на сервере и перезапустить `payment`:

   ```bash
   TBANK_TERMINAL_KEY=...
   TBANK_PASSWORD=...
   SITE_URL=http://<SERVER_IP>        # или https://<домен>, когда появится
   # Чек по 54-ФЗ: пусто = не отправляем. Иначе система налогообложения,
   # например usn_income. Что ставить — вопрос к бухгалтеру, не к коду.
   TBANK_TAXATION=
   TBANK_VAT=none
   ```

   ```bash
   docker compose -f docker-compose.prod.yml up -d payment
   ```

3. В кабинете банка включить уведомления и указать адрес вебхука:
   `<SITE_URL>/api/payments/notify`. **Это и есть единственный способ, которым
   платёж засчитывается:** возврат ученика на сайт ничего не подтверждает.
4. Проверить на тестовом терминале: купить курс, оплатить тестовой картой,
   вернуться на `/payment/<id>` и дождаться «Оплата прошла». Если страница висит
   в ожидании — уведомление не доходит; смотреть `docker compose -f
   docker-compose.prod.yml logs payment` и доступность `SITE_URL` снаружи.

> `SITE_URL` должен быть доступен из интернета: на `localhost` банку некуда
> прислать уведомление, и доступ не выдастся никогда.

---

## Роль sfc_app: перевести рантайм с суперюзера (один раз на сервере)

Сервисы должны ходить в базу ролью `sfc_app` без `SUPERUSER`. `sfc` остаётся
только для бэкапов, восстановления и ручного psql.

На чистой установке роль заводится сама при первом старте постгреса (нужен
`APP_DB_PASSWORD` в `.env`). На уже работающем сервере `initdb` не запускается,
поэтому один раз руками:

```bash
cd ~/sfc

# 1. Придумать пароль и дописать его в .env (в git этого файла нет)
python3 -c "import secrets; print('APP_DB_PASSWORD=' + secrets.token_urlsafe(24))" >> .env

# 2. Завести роль и передать ей владение таблицами
set -a; . ./.env; set +a
docker compose -f docker-compose.prod.yml exec -T postgres \
  psql -v ON_ERROR_STOP=1 -v pw="$APP_DB_PASSWORD" -U "$POSTGRES_USER" -d "$POSTGRES_DB" \
  < deploy/sql/app-role.sql

# 3. Переключить строку подключения сервисов (одна строка в .env)
#    DATABASE_URL=postgresql+asyncpg://sfc_app:<APP_DB_PASSWORD>@postgres:5432/sfc

# 4. Перечитать окружение (простой несколько секунд)
docker compose -f docker-compose.prod.yml up -d
```

Проверка:

```bash
# Роль не суперюзер и владеет таблицами
docker compose -f docker-compose.prod.yml exec postgres psql -U sfc -d sfc \
  -c "select rolname, rolsuper from pg_roles where rolname='sfc_app'" \
  -c "select tableowner, count(*) from pg_tables where schemaname='public' group by 1"
# Сервисы действительно ходят под ней
docker compose -f docker-compose.prod.yml exec postgres psql -U sfc -d sfc \
  -c "select usename, count(*) from pg_stat_activity where datname='sfc' group by 1"
# Миграции проходят (в логах любого сервиса после рестарта)
docker compose -f docker-compose.prod.yml logs content | grep -i alembic | tail -3
```

Если что-то пошло не так, откат это возврат прежней строки `DATABASE_URL`
(суперюзер `sfc`) и `up -d`: роль и владение таблицами этому не мешают.

## Обновление после изменений в коде

```bash
cd ~/sfc && git pull
docker compose -f docker-compose.prod.yml up -d --build
```

Миграции применяются автоматически при старте сервисов. Данные (БД, Redis,
картинки) в именованных volume — переживают пересборку и ребут.

## Полезное

```bash
# Логи
docker compose -f docker-compose.prod.yml logs -f auth landing content
# Стоп / старт
docker compose -f docker-compose.prod.yml down
docker compose -f docker-compose.prod.yml up -d
# Консоль MinIO (через SSH-туннель, порт 9001 наружу закрыт):
#   ssh -L 9001:127.0.0.1:9001 user@<SERVER_IP>  -> http://localhost:9001
```

### Бэкапы базы (автоматические)

Дамп снимает контейнер `backup` раз в сутки сам, настраивать на сервере нечего:
скрипт `deploy/backup.sh` приезжает автодеплоем вместе с остальным кодом. Копии
лежат в томе `sfc_backups`, их всегда `BACKUP_KEEP` штук (по умолчанию 2),
старые удаляются только ПОСЛЕ того, как новый дамп снят и прочитан обратно.

```bash
# Что происходит (стартовая строка, каждый снятый дамп, каждый удалённый старый)
docker compose -f docker-compose.prod.yml logs backup

# Какие копии есть сейчас
docker compose -f docker-compose.prod.yml exec backup ls -lh /backups

# Снять дамп прямо сейчас, не дожидаясь суток
docker compose -f docker-compose.prod.yml restart backup

# Забрать копию с сервера на свою машину
docker compose -f docker-compose.prod.yml cp backup:/backups/<имя>.dump .
scp root@<SERVER_IP>:~/sfc/<имя>.dump .
```

Восстановление в боевую базу (данные затираются, сначала остановить сервисы):

```bash
docker compose -f docker-compose.prod.yml stop auth user course access payment progress content
docker compose -f docker-compose.prod.yml exec -T postgres \
  pg_restore -U sfc -d sfc --clean --if-exists --no-owner < sfc-db-<дата>.dump
docker compose -f docker-compose.prod.yml start auth user course access payment progress content
```

Проверить дамп, ничего не ломая: восстановить его в отдельную базу
(`createdb -U sfc sfc_restore_test`, затем тот же `pg_restore -d sfc_restore_test`)
и сравнить `select count(*) from content_tasks` с боевой.

### Картинки и видео бэкапом НЕ покрыты

`backup` снимает только базу. Том `miniodata` (картинки задач, приложенные файлы,
видео-разборы) остаётся в единственном экземпляре, и копия на том же диске от
смерти диска всё равно не спасёт. Снять слепок руками можно так, но это заметный
расход места (контент уже сотни мегабайт, видео будут десятки гигабайт):

```bash
docker run --rm -v sfc_miniodata:/data -v ~/:/backup alpine \
  tar czf /backup/sfc-minio-$(date +%F).tar.gz -C /data .
```

Нормальное решение — внешнее хранилище: код к этому готов, это просто другие
`S3_*` в `.env`.

---

## Домен + HTTPS (позже)

Когда появится домен:

1. Навести A-запись домена на `<SERVER_IP>`.
2. Открыть 443: `sudo ufw allow 443/tcp`.
3. Терминировать TLS. Простой путь — поставить Certbot на хост и проксировать
   на gateway-контейнер (или добавить в стек `caddy`/`nginx-proxy` + companion
   для Let's Encrypt). Тогда:
   - фронт открывается по `https://<домен>/`;
   - `S3_ENDPOINT` в `.env` меняем на `https://media.<домен>` (поддомен на MinIO
     через тот же реверс-прокси) и пересобираем content, чтобы подписанные
     ссылки были https.

Точную обвязку HTTPS добавим отдельным шагом — здесь она сознательно не
захардкожена, чтобы не привязываться к ещё не выбранному домену.
