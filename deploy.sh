#!/usr/bin/env bash
# CLINED · Skrip deploy 1-perintah untuk VPS (git pull + build bundle + auto-restart + cek health)
set -euo pipefail

APP_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
cd "$APP_DIR"

echo "==> [1/4] Tarik update terbaru dari GitHub..."
if ! git rev-parse --abbrev-ref --symbolic-full-name '@{u}' >/dev/null 2>&1; then
  git branch --set-upstream-to=origin/main main 2>/dev/null || true
fi
git pull --ff-only origin main

echo "==> [2/4] Bangun bundle dist/..."
npm run build:bundles

echo "==> [3/4] Restart layanan CLINED..."
restarted=0
if command -v pm2 >/dev/null 2>&1 && pm2 jlist 2>/dev/null | grep -q '"name"'; then
  pm2 restart all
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

echo "==> [4/4] Cek kesehatan server..."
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
