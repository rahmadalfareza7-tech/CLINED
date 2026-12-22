#!/usr/bin/env bash
# CLINED · Skrip deploy 1-perintah untuk VPS (git pull + build bundle + auto-restart + cek health)
set -euo pipefail

APP_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
cd "$APP_DIR"

echo "==> [1/6] Tarik update terbaru dari GitHub..."
if ! git rev-parse --abbrev-ref --symbolic-full-name '@{u}' >/dev/null 2>&1; then
  git branch --set-upstream-to=origin/main main 2>/dev/null || true
fi
git pull --ff-only origin main

echo "==> [2/6] Bangun bundle dist/..."
npm run build:bundles

echo "==> [3/6] Pastikan limit upload Nginx mendukung PDF (160M) & bukti bayar..."
if command -v nginx >/dev/null 2>&1 && [ -d /etc/nginx/conf.d ] && [ -w /etc/nginx/conf.d ]; then
  NGINX_CONF="/etc/nginx/conf.d/clined-upload.conf"
  cat > "$NGINX_CONF" <<'EOF'
# CLINED · Izinkan upload PDF textbook (hingga 150 MB) & streaming Range PDF cepat tanpa buffering
client_max_body_size 160M;
proxy_read_timeout 300s;
proxy_send_timeout 300s;
EOF
  # Jika site config menimpa client_max_body_size di level server{}, perbarui ke 160M
  if [ -d /etc/nginx/sites-enabled ]; then
    for f in /etc/nginx/sites-enabled/*; do
      [ -f "$f" ] || continue
      if grep -qE 'client_max_body_size[[:space:]]+[0-9]+[kKmM]?' "$f"; then
        sed -i -E 's/client_max_body_size[[:space:]]+[0-9]+[kKmM]?/client_max_body_size 160M/g' "$f" || true
      fi
    done
  fi
  if nginx -t >/dev/null 2>&1; then
    systemctl reload nginx 2>/dev/null || service nginx reload 2>/dev/null || nginx -s reload 2>/dev/null || true
    echo "    ✓ Nginx client_max_body_size=160M aktif."
  else
    rm -f "$NGINX_CONF"
    echo "    ⚠️  Konfigurasi Nginx dilewati (nginx -t gagal)."
  fi
fi

echo "==> [4/6] Optimasi Fast Web View (Linearize) PDF textbook & seed deck flashcard blok..."
if ! command -v qpdf >/dev/null 2>&1 && command -v apt-get >/dev/null 2>&1 && [ "$(id -u)" -eq 0 ]; then
  DEBIAN_FRONTEND=noninteractive apt-get update -qq >/dev/null 2>&1 && DEBIAN_FRONTEND=noninteractive apt-get install -y -qq qpdf >/dev/null 2>&1 || true
fi
node tools/optimize-textbook-pdfs.mjs || true
node tools/seed-flashcard-decks.mjs || true
bash scripts/setup-backup-cron.sh || true

# Pastikan ada swap 2 GB pada VPS RAM kecil jika belum ada swap dan ruang disk cukup (>=4 GB)
if [ "$(id -u)" -eq 0 ] && command -v swapon >/dev/null 2>&1; then
  if [ -z "$(swapon --show --noheadings 2>/dev/null || true)" ] && [ ! -f /swapfile ]; then
    AVAIL_MB="$(df -Pm / | awk 'NR==2 {print $4}' 2>/dev/null || echo 0)"
    if [ "${AVAIL_MB:-0}" -ge 4096 ]; then
      echo "==> [4b/6] Menyiapkan swap 2 GB untuk mencegah OOM-kill di VPS RAM kecil..."
      (fallocate -l 2G /swapfile 2>/dev/null || dd if=/dev/zero of=/swapfile bs=1M count=2048 status=none) \
        && chmod 600 /swapfile \
        && mkswap /swapfile >/dev/null 2>&1 \
        && swapon /swapfile \
        && (grep -q '/swapfile' /etc/fstab || echo '/swapfile none swap sw 0 0' >> /etc/fstab) \
        && sysctl -w vm.swappiness=20 >/dev/null 2>&1 \
        && echo "    ✓ Swap 2 GB aktif (vm.swappiness=20)." || true
    fi
  fi
fi

echo "==> [5/6] Restart layanan CLINED..."
restarted=0
if command -v pm2 >/dev/null 2>&1 && pm2 jlist 2>/dev/null | grep -q '"name"'; then
  NODE_OPTIONS="--max-old-space-size=384" pm2 restart all --update-env --max-memory-restart 450M || pm2 restart all
  pm2 save >/dev/null 2>&1 || true
  restarted=1
elif command -v systemctl >/dev/null 2>&1; then
  svc="$(systemctl list-units --type=service --all --no-legend | awk '{print $1}' | grep -iE 'clined' | head -n 1 || true)"
  if [ -n "$svc" ]; then
    systemctl restart "$svc"
    restarted=1
  fi
fi

if [ "$restarted" -eq 0 ]; then
  echo "⚠️  Tidak menemukan PM2 atau systemd service bernama 'clined'. Restart manual proses Node kamu."
fi

echo "==> [6/6] Cek kesehatan server & diagnostik memori VPS..."
sleep 2
PORT_VAL="${PORT:-3000}"
if [ -f .env ]; then
  ENV_PORT="$(grep -E '^PORT=' .env | tail -n 1 | cut -d= -f2 | tr -d '[:space:]"'\''' || true)"
  [ -n "$ENV_PORT" ] && PORT_VAL="$ENV_PORT"
fi
if curl -fsS --max-time 5 "http://127.0.0.1:${PORT_VAL}/api/health" >/dev/null 2>&1; then
  echo "✅ Deploy selesai! CLINED online & sehat di port ${PORT_VAL}."
else
  echo "ℹ️  Update selesai. Cek status server kamu dengan: curl http://127.0.0.1:${PORT_VAL}/api/health"
fi
echo "--- Diagnostik Memori VPS ---"
free -h 2>/dev/null || true
swapon --show 2>/dev/null || true
if command -v pm2 >/dev/null 2>&1; then pm2 list --no-color 2>/dev/null || true; fi
dmesg -T 2>/dev/null | grep -iE 'oom|killed process|out of memory' | tail -n 6 || true
