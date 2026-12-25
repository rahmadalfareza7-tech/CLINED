#!/usr/bin/env bash
# Setup daily 00:00 WIB (17:00 UTC) Co-Ass maintenance cron (auto-archive rooms, expire referat access, purge 30d manual trash)
set -e
APP_DIR="${1:-/root/CLINED}"
CRON_LINE="0 17 * * * cd ${APP_DIR} && /usr/bin/env bash -c 'set -a; source .env; set +a; node tools/coass-cron.mjs >> /var/log/clined-coass-cron.log 2>&1'"
(crontab -l 2>/dev/null | grep -v 'tools/coass-cron.mjs'; echo "$CRON_LINE") | crontab -
echo "Co-Ass daily cron installed (00:00 WIB / 17:00 UTC)."
