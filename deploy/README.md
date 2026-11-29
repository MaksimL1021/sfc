# Deploy — SFC на одном сервере

Весь сайт крутится на одном VPS в контейнерах за nginx-gateway:

```
https://<домен>/              -> landing (Next.js)
https://<домен>/api/...       -> микросервисы (auth/user/course/access/payment/progress/content)
https://<домен>/sfccontent/.. -> MinIO: картинки, файлы и видео (браузер открывает подписанные ссылки)
```

Стек описан в корневом `docker-compose.prod.yml`. Внутри сервисы остаются
микросервисами, gateway сшивает их в один origin для браузера (без CORS).

> Пока `SITE_DOMAIN` в `.env` не задан и сертификат не выпущен, всё то же самое
> работает по голому IP и HTTP (`http://<SERVER_IP>/`, MinIO на `:9000`), и
> пароли ходят в открытую. До реальных пользователей пройти раздел
> «Домен + HTTPS».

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
- `S3_ENDPOINT` — адрес хранилища ДЛЯ БРАУЗЕРА: `https://<домен>` с доменом
  (путь бакета отдаёт тот же шлюз), `http://<SERVER_IP>:9000` без него.
- `SITE_URL` — адрес сайта снаружи: из него payment строит возврат и вебхук.
- `MAIL_SMTP_*` — если нужна реальная почта подтверждения (иначе коды не дойдут).
- `SITE_DOMAIN`, `CERTBOT_EMAIL` — когда подключаешь домен, см. «Домен + HTTPS».
  Пустой `SITE_DOMAIN` это рабочее состояние: сайт просто остаётся на http.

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

### Пользователи MinIO: сервис не должен ходить root-ключом

По умолчанию и `content`, и скрипты наливки контента ходили в хранилище
ROOT-ключами MinIO. Утечка любого из них давала не просто доступ к курсу, а
право стереть весь контент и все разборы. Поэтому заводятся двое:

| Пользователь | Права | Кому |
|---|---|---|
| `sfc-content` | чтение + запись в один бакет | сервису `content` (`S3_*` в `.env`) |
| `sfc-readonly` | только чтение | разработчику для `sync_local` (`PROD_S3_*`) |

```bash
docker compose -f docker-compose.prod.yml exec -T minio sh /opt/sfc/minio-users.sh
```

Скрипт создаёт политики, заводит пользователей, **проверяет права на деле**
(пишущий пишет, читающий читает и не пишет) и печатает готовый блок для `.env`.
Повторный запуск ничего не ломает: существующие пользователи не трогаются, их
ключи MinIO хранит необратимо и показать второй раз не может. Нужна смена
ключей — `--rotate`, но тогда старые перестают работать сразу, ещё до того как
`.env` обновлён.

Вписав ключи, перезапустить стек: `docker compose -f docker-compose.prod.yml up -d`.

> Вписывать надо **все четыре** строки разом. `MINIO_ROOT_USER`/`MINIO_ROOT_PASSWORD`
> это прежние значения `S3_ACCESS_KEY`/`S3_SECRET_KEY`: пока их нет, root-ключами
> служат `S3_*`, и смена одних только `S3_*` увела бы за собой и root.

Проверено, что сервисных прав хватает на всё, что делает `content`: многочастная
заливка (так грузится видео), `head_object`, `copy_object`, подписанные ссылки.
Чужой бакет сервисному ключу недоступен.

### Бэкапы (автоматические)

Копий две разновидности, и снимают их два контейнера:

| Что | Контейнер | Как часто | Сколько храним |
|---|---|---|---|
| Дамп базы | `backup` | раз в сутки (`BACKUP_INTERVAL`) | `BACKUP_KEEP`, по умолчанию 2 |
| Архив тома MinIO (картинки, файлы, видео) | `media-backup` | раз в неделю (`MEDIA_INTERVAL`) | `MEDIA_KEEP`, по умолчанию 1 |

Настраивать на сервере нечего: скрипты `deploy/backup.sh` и
`deploy/backup-media.sh` приезжают автодеплоем. Обе копии лежат в томе
`sfc_backups`. Старое удаляется только ПОСЛЕ того, как новая копия снята и
прочитана обратно (`pg_restore --list` для дампа, `tar -tf` для архива): иначе
ночной сбой съел бы единственную копию.

**Копии шифруются**, если в `.env` задан `BACKUP_PASSPHRASE` — в дампе
персональные данные учеников (почты, имена, хэши паролей). Без него скрипты
работают, но кладут всё открытым и пишут предупреждение в лог каждый виток.
Зашифрованные файлы получают суффикс `.enc`.

> Потеряешь `BACKUP_PASSPHRASE` — копии не открыть ничем. Храни его отдельно от
> сервера: пароль, лежащий рядом с бэкапом, защищает от любопытного, но не от
> того, кто унёс диск.

```bash
# Что происходит
docker compose -f docker-compose.prod.yml logs backup media-backup

# Какие копии есть сейчас
docker compose -f docker-compose.prod.yml exec backup ls -lh /backups

# Снять прямо сейчас, не дожидаясь расписания
docker compose -f docker-compose.prod.yml restart backup media-backup
```

#### Забрать копии к себе

Пока копии лежат в том же томе на том же диске, это защита от случайного
удаления, а не от смерти диска. Настоящей копия становится, когда она у тебя:

```bash
./deploy/fetch-backups.sh              # у СЕБЯ, не на сервере
```

Скрипт показывает, что лежит на сервере, тянет всё одним потоком (файлы в
именованном томе, обычный `scp` по ним не пройдёт) и ничего не удаляет.
Адрес и ключ переопределяются через `SFC_HOST` и `SFC_KEY`.

Расшифровать:

```bash
export BACKUP_PASSPHRASE='...'
openssl enc -d -aes-256-cbc -md sha512 -pbkdf2 -iter 200000 \
  -pass env:BACKUP_PASSPHRASE -in sfc-db-<дата>.dump.enc -out sfc-db-<дата>.dump
```

Параметры шифрования продублированы в `deploy/backup.sh` — меняешь там, поправь
и здесь, иначе старые копии перестанут открываться.

#### Восстановление

База (данные затираются, сначала остановить сервисы):

```bash
docker compose -f docker-compose.prod.yml stop auth user course access payment progress content
docker compose -f docker-compose.prod.yml exec -T postgres \
  pg_restore -U sfc -d sfc --clean --if-exists --no-owner < sfc-db-<дата>.dump
docker compose -f docker-compose.prod.yml start auth user course access payment progress content
```

Проверить дамп, ничего не ломая: восстановить его в отдельную базу
(`createdb -U sfc sfc_restore_test`, затем тот же `pg_restore -d sfc_restore_test`)
и сравнить `select count(*) from content_tasks` с боевой.

Контент (архив несжатый: PNG и видео и так сжаты, gzip тратил бы минуты
процессора на каждый гигабайт ради процентов):

```bash
docker compose -f docker-compose.prod.yml stop minio content
docker run --rm -v sfc_miniodata:/data -v "$PWD":/b alpine \
  sh -c 'rm -rf /data/* && tar -xf /b/sfc-media-<дата>.tar -C /data'
docker compose -f docker-compose.prod.yml start minio content
```

#### Место на диске

`media-backup` перед каждым витком сверяет размер тома со свободным местом и
пропускает виток, если архив не влезет с запасом в десять процентов. Это не
перестраховка: диск у сервера небольшой, контент растёт видео, и архив, который
не влез, оставил бы без места ВЕСЬ стек, включая базу. Пропуск виден в логе
(`ПРОПУСК: нужно ~…, свободно …`).

Настоящее решение, когда видео станет много — внешнее хранилище: код к этому
готов, это просто другие `S3_*` в `.env`.

---

## Домен + HTTPS

Схема такая: сайт живёт на `https://<домен>`, хранилище (картинки задач,
приложенные файлы, видео-разборы) — там же, по пути бакета
`https://<домен>/<S3_BUCKET>/...`. Сертификат выпускает Let's Encrypt через
контейнер `certbot`.

Хранилище обязано быть на https, и это не косметика: подписанные ссылки открывает
сам браузер ученика, и если страница пришла по https, а ссылка на картинку по
http, браузер её просто заблокирует (mixed content) — курс останется без единой
иллюстрации и без видео.

Отдельного поддомена под хранилище нет намеренно. Ссылки у нас path-style, то
есть `<endpoint>/<бакет>/<ключ>`, поэтому достаточно отдать путь бакета с того же
origin: подпись SigV4 считается в том числе по `Host`, а он тут ровно тот, каким
content ссылку подписывал. Плата за это — имя бакета в URL-пространстве сайта.
Понадобится отделить медиа-трафик (CDN, внешнее хранилище) — заводится поддомен
`media`, A-запись на него и `-d media.<домен>` в сертификате, а в
`tls.conf.template` маршрут переезжает в свой `server`.

### 1. DNS

Три A-записи, все на IP сервера:

| Запись | Тип | Значение |
|--------|-----|----------|
| `@`    | A   | `<SERVER_IP>` |
| `www`  | A   | `<SERVER_IP>` |

У reg.ru обе делает кнопка «Подключение домена → Указать IP-адрес» (в редактор
зоны ходить не надо). Проверить, что доехало:

```bash
dig +short <домен> www.<домен> @8.8.8.8   # ждём IP сервера
```

Пока DNS не доехал, выпускать сертификат бесполезно: Let's Encrypt ходит за
проверкой по этим именам, а у неё лимит 5 неудач в час.

### 2. Открыть порт и прописать домен

```bash
sudo ufw allow 443/tcp
```

В `.env` на сервере (он не в git, автодеплой его не трогает):

```bash
SITE_DOMAIN=<домен>          # без схемы и без www
CERTBOT_EMAIL=<почта>        # сюда придёт письмо, если продление сломается
```

Остальные две переменные (`SITE_URL`, `S3_ENDPOINT`) правим ПОСЛЕ выпуска
сертификата, шагом 4: до него сайта на https ещё нет.

### 3. Выпустить сертификат

```bash
cd /root/sfc
git pull                                                  # нужна прод-обвязка шлюза
docker compose -f docker-compose.prod.yml up -d --build gateway certbot

# Проверка: ACME-файл должен отдаваться по домену (200 и слово ok).
# ВАЖНО: проверять НЕ с самого сервера — у него в DNS-кэше ещё старый адрес
# домена (у регистратора это парковка), и curl оттуда вернёт чужую страницу.
# Выполняй с любой другой машины, либо подставь адрес руками:
docker compose -f docker-compose.prod.yml exec -T certbot \
  sh -c 'mkdir -p /var/www/certbot/.well-known/acme-challenge && echo ok > /var/www/certbot/.well-known/acme-challenge/test'
curl -s --resolve <домен>:80:127.0.0.1 http://<домен>/.well-known/acme-challenge/test

docker compose -f docker-compose.prod.yml run --rm --entrypoint certbot certbot \
  certonly --webroot -w /var/www/certbot \
  -d <домен> -d www.<домен> \
  --email <почта> --agree-tos --no-eff-email

docker compose -f docker-compose.prod.yml restart gateway
```

`restart` обязателен: режим (http или https) шлюз выбирает на старте контейнера,
скриптом `nginx/40-tls.sh`. В логе должно появиться «сертификат на … на месте».

Сломалось — гоняй с `--dry-run`: у Let's Encrypt лимит 5 выпусков на домен в
неделю, а у проверочного сервера лимитов нет.

### 4. Переключить сайт и хранилище на https

В `.env` на сервере:

```bash
SITE_URL=https://<домен>
S3_ENDPOINT=https://<домен>
S3_SECURE=true
```

```bash
docker compose -f docker-compose.prod.yml up -d
```

Переменные читают `content` (подписывает ссылки на медиа) и `payment` (строит из
`SITE_URL` адреса возврата и вебхука), но поднимать стек надо ЦЕЛИКОМ, а не эти
два сервиса по именам: compose тянет за ними зависимости и на половине пути
может сорваться (`No such container`), оставив сервисы снятыми. `up -d` без имён
пересоздаёт только то, у чего изменилась конфигурация, и доводит остальных до
запущенного состояния.

Выданные до этого ссылки на картинки протухнут сами (6 ч), перезагрузка страницы
выдаст новые. А вот ученики, залогиненные по старому адресу (IP), разлогинятся:
токены лежат в localStorage, а он у каждого origin свой.

Последний шаг — переписать адрес вебхука в кабинете Т-Банка на
`https://<домен>/api/payments/notify` (см. раздел 6).

### 5. Проверить

Опять же не с самого сервера (его DNS-кэш), либо с подстановкой адреса:

```bash
R="--resolve <домен>:443:127.0.0.1 --resolve www.<домен>:443:127.0.0.1 --resolve <домен>:80:127.0.0.1"
curl -sI $R https://<домен>/ | head -1                  # 200
curl -sI $R http://<домен>/ | head -2                   # 301 на https
curl -sI $R https://www.<домен>/ | head -2              # 301 на apex
curl -s  $R https://<домен>/api/courses | head -c 200   # каталог
```

Медиа проверяется подписанной ссылкой, не голым путём (без подписи хранилище
законно отвечает 403):

```bash
docker compose -f docker-compose.prod.yml exec -T content python -c "
from app.core.config import get_settings
from app.core.storage import presigned_get_url, _internal_client
s = get_settings()
key = _internal_client().list_objects_v2(Bucket=s.s3_bucket, Prefix='numbers/', MaxKeys=1)['Contents'][0]['Key']
print(presigned_get_url(key, s))"
# полученную ссылку забрать тем же curl с --resolve: ждём 200 и image/png
```

И глазами: открыть курс, убедиться, что грузятся картинки задач и видео-разбор
(они идут с `https://<домен>/<S3_BUCKET>/...`), и что в адресной строке замок
без предупреждений.

### Как это устроено (и что чинить, когда сломается)

- **Шлюз никогда не падает из-за сертификата.** `nginx/40-tls.sh` на старте
  смотрит, лежит ли сертификат в `/etc/letsencrypt/live/$SITE_DOMAIN`, и
  включает либо http-режим (сайт прямо на :80), либо https (:443 + 301 с :80).
  Это важно для автодеплоя: он гоняет `up -d --build` на каждый пуш в main, и
  конфиг, требующий отсутствующий файл, уронил бы сайт целиком.
- **Обращение по IP продолжает работать** по http: на :80 отдельный
  `default_server` без редиректа. На нём же держится healthcheck автодеплоя
  (`curl http://localhost/` ждёт 200).
- **Продление автоматическое.** Контейнер `certbot` дважды в сутки зовёт
  `certbot renew` (до последних 30 дней срока это пустая операция), а шлюз раз в
  6 часов перечитывает конфиг сам (`nginx/50-reload.sh`): достучаться из certbot
  до соседнего контейнера нечем. Проверить вручную:
  `docker compose -f docker-compose.prod.yml run --rm --entrypoint certbot certbot renew --dry-run`.
- **Маршруты сайта лежат в `nginx/routes.inc`** и общие с локальным стеком;
  прод-обвязка (ACME, редирект, TLS-серверы) — в `nginx/prod.conf.template` и
  `nginx/tls.conf.template`, домен в них подставляет сам образ nginx из
  `SITE_DOMAIN`. Правка любого из этих файлов требует пересоздать шлюз:
  `docker compose -f docker-compose.prod.yml up -d --force-recreate gateway`.
- **Порт 9000 (MinIO) наружу НЕ опубликован**, он привязан к `127.0.0.1`.
  Снаружи к хранилищу ходят по `https://<домен>/<S3_BUCKET>/`, тем же шлюзом:
  и ученик за картинкой, и разработчик, наливающий себе контент
  (`PROD_S3_ENDPOINT` в его `.env` — это домен, а не порт).
  **`ufw deny 9000/tcp` для этого НЕ годится:** цепочка `DOCKER-USER` пуста,
  docker публикует порты в обход ufw, и правило просто не сработает. Закрывает
  порт именно привязка к localhost в compose.
- **Схема API закрыта на проде.** `/api/docs`, `/api/redoc` и `/api/openapi.json`
  отдают 404 (`nginx/prod-hardening.inc`). Локально они по-прежнему открыты:
  разработчику они нужны, а в интернете это карта всех ручек платформы.
- **Заголовки безопасности** стоят в `nginx/routes.inc`, то есть одинаково
  локально и на проде: `X-Content-Type-Options`, `X-Frame-Options`,
  `Referrer-Policy`, `Permissions-Policy` (плюс HSTS на https-сервере).
- **`Content-Security-Policy` ставит не шлюз, а сам Next** — в
  `frontend/landing/middleware.ts`, с одноразовым nonce на каждый ответ.
  Рубильник `CSP_REPORT_ONLY=true` в `.env` переводит её в режим «только
  жалобы в консоль», ничего не блокируя: так её и стоит включать первый раз.

### Банк задач

Сервис `content` выдаёт опубликованный каталог по активному доступу к
`ege-full-2027`. До первой публикации раздел скрыт в навигации. Таблицы
`content_bank_*` находятся в PostgreSQL, медиа — в префиксе `task-bank/media/`
нашего бакета. Архив PostgreSQL и архив MinIO входят в действующие бэкапы.
Для восстановления берите дамп и копию объектов, покрывающую его версии.
Проверяйте восстановление вне боевого стека. Выгрузка бэкапов на другой носитель
описана выше. Временный том `bank_cache` можно заново наполнить из источника.

`task-bank-sync` стартует вместе с Compose. На пустой базе он собирает первый
каталог. Затем проверяет весь источник ежедневно в 20:00 по Москве; время последнего успеха
хранится в БД. При ошибке повторяет через 15 минут. Одновременную публикацию
исключает блокировка PostgreSQL. Учитывайте место для кеша загрузок, объектов
MinIO и резервной копии. Хеш содержимого позволяет повторно использовать файлы.

Для первоначальной загрузки из уже подготовленного локального архива можно до
старта воркера положить в его том `bootstrap/index.json` и
`bootstrap/task-bank/{catalog,media}/`. На пустой базе он использует этот архив
автоматически. Для разового импорта с примонтированным архивом:

```sh
docker compose -f docker-compose.prod.yml run --rm \
  -v /path/to/bootstrap:/bootstrap:ro task-bank-sync \
  python -m app.sync_bank --bootstrap /bootstrap
```

Пропажа ID из двух последовательных полных выгрузок подтверждает снятие задачи.
Явный флаг скрытия действует сразу. Пустая группа или сокращение группы больше
чем на 20% останавливает публикацию до следующей успешной сверки. Ручные
редакции, скрытие и сложность остаются в таблице исправлений. Изменившиеся
исходники адаптированных задач перечисляет редакторский
`GET /api/content/task-bank/status?course=ege-full-2027`. Там же текущая версия
и последняя ошибка. `GET/PUT /api/content/task-bank/{id}/edition` читают и
заменяют редакцию целиком. При записи передаётся токен прочитанной версии;
конфликт возвращает 409. При пустых html и answer (null) используется исходник.

Для оповещений можно задать `BANK_ALERT_WEBHOOK` в .env. Воркер отправляет
JSON с полем `text` один раз за серию ошибок: сразу при аномалии каталога
или после суток неудачных попыток. Healthcheck становится unhealthy, если
успешной публикации не было больше восьми суток. Диагностика и откат:

```sh
docker compose -f docker-compose.prod.yml logs --tail=100 task-bank-sync
docker compose -f docker-compose.prod.yml run --rm task-bank-sync python -m app.sync_bank --rollback RELEASE_ID
```

Откат переключает указатель на существующую версию. Для следующей плановой
проверки отсчёт недели начинается снова. Исторические версии, их объекты и
ручные исправления сохраняются.


### Импорт материалов КомпЕГЭ

`variants-sync` обновляет существующую витрину с 2025/2026 учебного года и загружает материалы из источника на VPS. При первом запуске импорт начинается сразу. После этого оба воркера используют расписание 20:00 в `Europe/Moscow` и отметку последнего законченного прогона в своих томах. После пропущенного запуска проверка выполняется при старте.

Пригодные для проверки редакции находятся в PostgreSQL, медиа и архивы остальных доступных вариантов — в закрытом бакете. `GET /api/content/variants/import-health` возвращает время и суммарные результаты последнего законченного обхода. Условия и ссылки на файлы выдаются через `/api/content/variants/<slug>/material?course=ege-full-2027` с проверкой доступа к курсу.

У воркера есть отдельный том `kompege_account` для серверного профиля Chromium. При отсутствии действующего входа варианты с авторизацией отмечаются как `login_required`. Варианты с одной попыткой пропускаются. Материал из авторизованного просмотра попадает в закрытый архив условий без ключей. Содержимое профиля следует хранить только на доверенном сервере.
