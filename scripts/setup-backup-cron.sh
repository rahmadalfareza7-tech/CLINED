#!/usr/bin/env bash
# CLINED · Pasang cron harian backup PostgreSQL (.sql.gz) + rotasi 7 hari + sync Google Drive (rclone)
set -euo pipefail

APP_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
NODE_BIN="$(command -v node || echo /usr/bin/node)"
CRON_FILE="/etc/cron.d/clined-db-backup"

if ! command -v rclone >/dev/null 2>&1 && command -v apt-get >/dev/null 2>&1 && [ "$(id -u)" -eq 0 ]; then
  DEBIAN_FRONTEND=noninteractive apt-get update -qq >/dev/null 2>&1 && DEBIAN_FRONTEND=noninteractive apt-get install -y -qq rclone >/dev/null 2>&1 || true
fi

if [ -d /etc/cron.d ] && [ -w /etc/cron.d ]; then
  cat > "$CRON_FILE" <<EOF
# CLINED · Backup harian PostgreSQL jam 03:00 WIB (20:00 UTC), rotasi lokal 7 hari + Google Drive
SHELL=/bin/bash
PATH=/usr/local/sbin:/usr/local/bin:/usr/sbin:/usr/bin:/sbin:/bin
0 20 * * * root cd ${APP_DIR} && ${NODE_BIN} tools/backup-db.mjs >> /var/log/clined-backup.log 2>&1
EOF
  chmod 644 "$CRON_FILE"
  echo "    ✓ Cron backup harian DB aktif (${CRON_FILE}, 03:00 WIB setiap hari)."
else
  echo "    ℹ️  /etc/cron.d tidak dapat ditulis — pasang cron manual: 0 20 * * * cd ${APP_DIR} && node tools/backup-db.mjs"
fi
