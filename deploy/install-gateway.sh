#!/usr/bin/env bash
# Install/refresh the SFC gateway config into the system nginx, then reload it.
#
# WHY THIS EXISTS: the CD pipeline (.github/workflows/deploy.yml) deploys the
# containers but NOT the system nginx config. Installing deploy/nginx/sfc.conf
# into /etc/nginx/conf.d/ is a manual step, so it silently goes stale whenever
# that file changes (this is what caused /api/* to 404 into the Next.js app).
#
# Run on the server whenever deploy/nginx/sfc.conf changes:
#   ~/sfc/deploy/install-gateway.sh
#
# Uses `reload` (not `restart`) — it does NOT interrupt the co-hosted
# egesosite.ru, and only touches conf.d/sfc.conf. The egesosite.ru server block
# is never modified by this script.
set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
SRC="$SCRIPT_DIR/nginx/sfc.conf"
DEST="/etc/nginx/conf.d/sfc.conf"

if [[ ! -f "$SRC" ]]; then
  echo "error: gateway config not found at $SRC" >&2
  exit 1
fi

echo "Installing $SRC -> $DEST"
sudo cp "$SRC" "$DEST"

echo "Testing nginx config..."
sudo nginx -t

echo "Reloading nginx (graceful; does not touch egesosite.ru)..."
sudo systemctl reload nginx

echo "Done — gateway config is live. Verify:"
echo "  curl -s -o /dev/null -w '%{http_code}\\n' http://127.0.0.1/api/docs   # expect 200"
