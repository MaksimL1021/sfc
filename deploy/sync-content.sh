#!/usr/bin/env bash
# Mirror course content (task images, JSONL seed, later video) FROM the shared
# Yandex Object Storage bucket INTO the server's on-server MinIO.
#
# Run once on the server after `minio` is up, before (or right after) `content`:
#   deploy/sync-content.sh
#
# Re-run any time to pull new content — `mc mirror --overwrite` copies only what
# changed. Reads creds from .env (SRC_S3_* = Yandex source, S3_* = MinIO target).
#
# Uses the minio/mc client in a throwaway container on the compose network, so
# nothing needs to be installed on the host. The container reaches MinIO by its
# service name (minio:9000) over the `sfc_default` network created by the stack.
set -euo pipefail

cd "$(dirname "${BASH_SOURCE[0]}")/.."   # repo root (where .env lives)

if [[ ! -f .env ]]; then
  echo "error: .env not found in repo root (cp .env.prod.example .env first)" >&2
  exit 1
fi
set -a; source .env; set +a

: "${SRC_S3_ENDPOINT:?set SRC_S3_ENDPOINT in .env}"
: "${SRC_S3_ACCESS_KEY:?set SRC_S3_ACCESS_KEY in .env (shared Yandex read key)}"
: "${SRC_S3_SECRET_KEY:?set SRC_S3_SECRET_KEY in .env}"
: "${SRC_S3_BUCKET:?set SRC_S3_BUCKET in .env}"
: "${S3_ACCESS_KEY:?set S3_ACCESS_KEY in .env}"
: "${S3_SECRET_KEY:?set S3_SECRET_KEY in .env}"
: "${S3_BUCKET:?set S3_BUCKET in .env}"

NETWORK="${SFC_NETWORK:-sfc_default}"

echo "Mirroring ${SRC_S3_BUCKET} (Yandex) -> ${S3_BUCKET} (server MinIO)..."
docker run --rm --network "$NETWORK" \
  -e SRC_S3_ENDPOINT -e SRC_S3_ACCESS_KEY -e SRC_S3_SECRET_KEY -e SRC_S3_BUCKET \
  -e S3_ACCESS_KEY -e S3_SECRET_KEY -e S3_BUCKET \
  --entrypoint sh quay.io/minio/mc -c '
    set -e
    mc alias set src "$SRC_S3_ENDPOINT" "$SRC_S3_ACCESS_KEY" "$SRC_S3_SECRET_KEY" >/dev/null
    mc alias set dst http://minio:9000 "$S3_ACCESS_KEY" "$S3_SECRET_KEY" >/dev/null
    mc mb --ignore-existing "dst/$S3_BUCKET"
    mc mirror --overwrite --remove "src/$SRC_S3_BUCKET" "dst/$S3_BUCKET"
    echo "---"
    echo "Objects now in server MinIO bucket $S3_BUCKET:"
    mc ls --recursive "dst/$S3_BUCKET" | wc -l
  '

echo "Done. If content already started before this sync, reseed the task table:"
echo "  docker compose -f docker-compose.prod.yml exec content python -m app.seed_content"
