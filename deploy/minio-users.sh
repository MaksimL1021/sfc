#!/bin/sh
# Завести в MinIO пользователей с ограниченными правами и проверить их.
#
# Зачем: по умолчанию и сервис content, и скрипты наливки контента ходят в
# хранилище ROOT-ключами MinIO. Утечка любого из них давала бы не просто доступ
# к курсу, а право стереть весь контент и все разборы. Здесь заводятся двое:
#
#   sfc-content   чтение + запись в один бакет (этим живёт сервис);
#   sfc-readonly  только чтение (этим разработчики наливают себе копию).
#
# Запускать НА СЕРВЕРЕ, из каталога стека, один раз:
#   docker compose -f docker-compose.prod.yml exec -T minio sh /opt/sfc/minio-users.sh
#
# Повторный запуск ничего не ломает: политики перезаписываются, существующие
# пользователи не трогаются. Чтобы сменить ключи (ротация, утечка), передать
# --rotate: тогда пользователи пересоздаются с новыми паролями, и СТАРЫЕ
# перестают работать сразу, ещё до того, как .env обновлён.
set -eu

ROTATE=no
[ "${1:-}" = "--rotate" ] && ROTATE=yes

BUCKET="${S3_BUCKET:?S3_BUCKET не задан}"
ROOT_USER="${MINIO_ROOT_USER:?MINIO_ROOT_USER не задан}"
ROOT_PASSWORD="${MINIO_ROOT_PASSWORD:?MINIO_ROOT_PASSWORD не задан}"
RW_USER="${SFC_RW_USER:-sfc-content}"
RO_USER="${SFC_RO_USER:-sfc-readonly}"
ALIAS=sfcadmin

# Ключ идёт в URL подписанной ссылки и в .env, поэтому только буквы и цифры:
# слэш или плюс из base64 ломали бы и то, и другое.
gen() {
    head -c 48 /dev/urandom | base64 | tr -dc 'A-Za-z0-9' | cut -c1-40
}

mc --quiet alias set "$ALIAS" "http://127.0.0.1:9000" "$ROOT_USER" "$ROOT_PASSWORD" >/dev/null

# --- политики ---------------------------------------------------------------
# ListBucketMultipartUploads и компания нужны разборам: видео заливается
# многочастной загрузкой (upload_fileobj), и без них она падает на середине.
cat > /tmp/sfc-rw.json <<JSON
{
  "Version": "2012-10-17",
  "Statement": [
    {
      "Effect": "Allow",
      "Action": ["s3:GetBucketLocation", "s3:ListBucket", "s3:ListBucketMultipartUploads"],
      "Resource": ["arn:aws:s3:::$BUCKET"]
    },
    {
      "Effect": "Allow",
      "Action": [
        "s3:GetObject", "s3:PutObject", "s3:DeleteObject",
        "s3:AbortMultipartUpload", "s3:ListMultipartUploadParts"
      ],
      "Resource": ["arn:aws:s3:::$BUCKET/*"]
    }
  ]
}
JSON

cat > /tmp/sfc-ro.json <<JSON
{
  "Version": "2012-10-17",
  "Statement": [
    {
      "Effect": "Allow",
      "Action": ["s3:GetBucketLocation", "s3:ListBucket"],
      "Resource": ["arn:aws:s3:::$BUCKET"]
    },
    {
      "Effect": "Allow",
      "Action": ["s3:GetObject"],
      "Resource": ["arn:aws:s3:::$BUCKET/*"]
    }
  ]
}
JSON

mc --quiet admin policy create "$ALIAS" sfc-content-rw /tmp/sfc-rw.json >/dev/null
mc --quiet admin policy create "$ALIAS" sfc-content-ro /tmp/sfc-ro.json >/dev/null
echo "политики sfc-content-rw и sfc-content-ro записаны (бакет $BUCKET)"

# --- пользователи -----------------------------------------------------------
ensure_user() {
    user="$1"
    policy="$2"
    if mc --quiet admin user info "$ALIAS" "$user" >/dev/null 2>&1; then
        if [ "$ROTATE" = no ]; then
            echo "$user: уже существует, ключ не трогаю (нужна смена — запусти с --rotate)"
            eval "${3}_PASS=''"
            mc --quiet admin policy attach "$ALIAS" "$policy" --user "$user" >/dev/null 2>&1 || true
            return 0
        fi
        mc --quiet admin user remove "$ALIAS" "$user" >/dev/null
        echo "$user: удалён для пересоздания (--rotate), старый ключ больше не работает"
    fi
    pass=$(gen)
    mc --quiet admin user add "$ALIAS" "$user" "$pass" >/dev/null
    mc --quiet admin policy attach "$ALIAS" "$policy" --user "$user" >/dev/null
    eval "${3}_PASS=\$pass"
    echo "$user: заведён, политика $policy"
}

RW_PASS=''
RO_PASS=''
ensure_user "$RW_USER" sfc-content-rw RW
ensure_user "$RO_USER" sfc-content-ro RO

# --- самопроверка -----------------------------------------------------------
# Смысл не в том, что команды прошли, а в том, что права именно такие, как
# задумано: пишущий пишет, читающий читает и НЕ пишет. Политику легко написать
# так, что она разрешает всё или ничего, и заметить это на проде поздно.
if [ -n "$RW_PASS" ] && [ -n "$RO_PASS" ]; then
    probe="/tmp/sfc-selftest"
    key="_selftest/probe-$(date -u '+%Y%m%d-%H%M%S')"
    echo "selftest" > "$probe"
    mc --quiet alias set sfcrw "http://127.0.0.1:9000" "$RW_USER" "$RW_PASS" >/dev/null
    mc --quiet alias set sfcro "http://127.0.0.1:9000" "$RO_USER" "$RO_PASS" >/dev/null

    mc --quiet cp "$probe" "sfcrw/$BUCKET/$key" >/dev/null
    echo "проверка: запись от $RW_USER — ок"
    mc --quiet cat "sfcro/$BUCKET/$key" >/dev/null
    echo "проверка: чтение от $RO_USER — ок"
    if mc --quiet cp "$probe" "sfcro/$BUCKET/$key.denied" >/dev/null 2>&1; then
        echo "ОШИБКА: $RO_USER смог записать, политика слишком широкая"
        mc --quiet rm "sfcro/$BUCKET/$key.denied" >/dev/null 2>&1 || true
        exit 1
    fi
    echo "проверка: запись от $RO_USER запрещена — ок"
    mc --quiet rm "sfcrw/$BUCKET/$key" >/dev/null
    echo "проверка: удаление от $RW_USER — ок"
    rm -f "$probe"

    cat <<ENVBLOCK

--- вписать в .env на сервере (и перезапустить стек) ---
# ROOT-ключи MinIO. Остаются прежними, просто переезжают в свои переменные:
# раньше их роль играли S3_ACCESS_KEY/S3_SECRET_KEY.
MINIO_ROOT_USER=$ROOT_USER
MINIO_ROOT_PASSWORD=$ROOT_PASSWORD
# Ключи сервиса content: права только на бакет $BUCKET.
S3_ACCESS_KEY=$RW_USER
S3_SECRET_KEY=$RW_PASS

--- а это в .env разработчику, который наливает себе контент ---
PROD_S3_ACCESS_KEY=$RO_USER
PROD_S3_SECRET_KEY=$RO_PASS
ENVBLOCK
else
    echo
    echo "Пользователи уже были заведены раньше, их ключи здесь не показать:"
    echo "MinIO хранит пароль необратимо. Нужны новые — запусти с --rotate."
fi
