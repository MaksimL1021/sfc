#!/bin/sh
# Ежедневный дамп боевой базы с ротацией.
#
# Запускается контейнером `backup` из docker-compose.prod.yml и больше ничем:
# внутри обычный цикл со sleep. Расписание живёт в репозитории и уезжает
# автодеплоем, в отличие от systemd-таймера, который пришлось бы ставить руками
# и который не видно ни в `docker compose ps`, ни в логах стека.
#
# Порядок внутри витка важен: сначала снимается новый дамп и проверяется на
# читаемость, и только потом удаляются старые. Наоборот нельзя: ночной сбой
# (кончилось место, не поднялся постгрес) съел бы единственную копию.
set -eu

BACKUP_DIR="${BACKUP_DIR:-/backups}"
BACKUP_KEEP="${BACKUP_KEEP:-2}"
BACKUP_INTERVAL="${BACKUP_INTERVAL:-86400}"
# После неудачи ждём меньше суток: разовая осечка не должна стоить целого дня
# без свежей копии.
BACKUP_RETRY_INTERVAL="${BACKUP_RETRY_INTERVAL:-900}"
PREFIX="sfc-db-"

log() {
    echo "$(date -u '+%Y-%m-%d %H:%M:%S') backup: $*"
}

dump_once() {
    # Секунды в имени обязательны: без них два дампа внутри одной минуты
    # (например два `restart backup` подряд) молча затирают друг друга.
    stamp=$(date -u '+%Y%m%d-%H%M%S')
    tmp="$BACKUP_DIR/.$PREFIX$stamp.dump.part"
    final="$BACKUP_DIR/$PREFIX$stamp.dump"

    rm -f "$tmp"
    if ! pg_dump -Fc -f "$tmp"; then
        log "ОШИБКА: pg_dump не отработал, старые копии оставлены как есть"
        rm -f "$tmp"
        return 1
    fi
    # Дамп, который не читается, бесполезен, а по размеру файла этого не видно.
    if ! pg_restore --list "$tmp" >/dev/null 2>&1; then
        log "ОШИБКА: дамп не читается, выбрасываем его и оставляем старые копии"
        rm -f "$tmp"
        return 1
    fi
    mv "$tmp" "$final"
    log "снят $(basename "$final"), $(du -h "$final" | cut -f1)"
}

rotate() {
    keep="$BACKUP_KEEP"
    # KEEP=0 означало бы «снять дамп и тут же стереть», так что ниже одной не опускаемся.
    [ "$keep" -lt 1 ] && keep=1
    ls -1t "$BACKUP_DIR/$PREFIX"*.dump 2>/dev/null | tail -n "+$((keep + 1))" | while read -r old; do
        rm -f "$old"
        log "удалён старый $(basename "$old")"
    done
}

mkdir -p "$BACKUP_DIR"
log "старт: раз в ${BACKUP_INTERVAL}s, храним ${BACKUP_KEEP} копий в ${BACKUP_DIR}"

while true; do
    if dump_once; then
        rotate
        sleep "$BACKUP_INTERVAL"
    else
        log "повтор через ${BACKUP_RETRY_INTERVAL}s"
        sleep "$BACKUP_RETRY_INTERVAL"
    fi
done
