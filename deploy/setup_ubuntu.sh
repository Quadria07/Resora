#!/usr/bin/env bash
set -euo pipefail

APP_DIR="/opt/resora"
DATA_DIR="/var/lib/resora"
ENV_DIR="/etc/resora"
WEB_DIR="/var/www/resora"

echo "=== [1/7] Installing system packages ==="
sudo apt-get update -y
sudo apt-get install -y python3 python3-venv python3-pip git nginx curl ca-certificates gnupg

if ! command -v node >/dev/null 2>&1 || [ "$(node -v | sed 's/v//' | cut -d. -f1)" -lt 20 ]; then
  echo "=== Installing Node.js 20 LTS ==="
  curl -fsSL https://deb.nodesource.com/setup_20.x | sudo -E bash -
  sudo apt-get install -y nodejs
fi

if ! command -v cloudflared >/dev/null 2>&1; then
  echo "=== Installing cloudflared ==="
  ARCH="$(dpkg --print-architecture)"
  curl -fsSL "https://github.com/cloudflare/cloudflared/releases/latest/download/cloudflared-linux-${ARCH}" -o /tmp/cloudflared
  sudo install -m 0755 /tmp/cloudflared /usr/local/bin/cloudflared
  rm -f /tmp/cloudflared
fi

echo "=== [2/7] Preparing persistent directories ==="
sudo mkdir -p "$DATA_DIR" "$ENV_DIR" "$WEB_DIR"
sudo chown -R ubuntu:ubuntu "$DATA_DIR" "$APP_DIR"

# Preserve existing DB if already in DATA_DIR; otherwise copy uploaded DB if present
if [ ! -f "$DATA_DIR/resora.db" ] && [ -f "$APP_DIR/backend/resora_dev.db" ]; then
  echo "Copying existing SQLite database to persistent path $DATA_DIR/resora.db"
  cp "$APP_DIR/backend/resora_dev.db" "$DATA_DIR/resora.db"
fi
chmod 640 "$DATA_DIR/resora.db" 2>/dev/null || true

echo "=== [3/7] Configuring production backend environment ==="
if [ ! -f "$ENV_DIR/backend.env" ]; then
  JWT_SECRET="$(python3 -c 'import secrets; print(secrets.token_urlsafe(48))')"
  sudo tee "$ENV_DIR/backend.env" >/dev/null <<EOF
APP_ENV=production
APP_NAME=Resora API
JWT_SECRET_KEY=${JWT_SECRET}
JWT_ALGORITHM=HS256
JWT_EXPIRE_MINUTES=60
DATABASE_URL=sqlite:////var/lib/resora/resora.db
CORS_ORIGINS=http://localhost:3000,http://127.0.0.1:80
EOF
  sudo chmod 600 "$ENV_DIR/backend.env"
  sudo chown root:ubuntu "$ENV_DIR/backend.env"
  sudo chmod 640 "$ENV_DIR/backend.env"
fi

echo "=== [4/7] Installing backend dependencies ==="
cd "$APP_DIR/backend"
if [ ! -d ".venv" ]; then
  python3 -m venv .venv
fi
.venv/bin/pip install --upgrade pip
.venv/bin/pip install .

echo "=== [5/7] Building frontend for production ==="
cd "$APP_DIR/frontend"
npm ci
npm run build
sudo rm -rf "$WEB_DIR"/*
sudo cp -r dist/* "$WEB_DIR"/
sudo chown -R www-data:www-data "$WEB_DIR"

echo "=== [6/7] Configuring Nginx and systemd services ==="
sudo cp "$APP_DIR/deploy/nginx-resora.conf" /etc/nginx/sites-available/resora
sudo ln -sf /etc/nginx/sites-available/resora /etc/nginx/sites-enabled/resora
sudo rm -f /etc/nginx/sites-enabled/default
sudo nginx -t
sudo systemctl enable --now nginx
sudo systemctl reload nginx

sudo cp "$APP_DIR/deploy/resora-backend.service" /etc/systemd/system/resora-backend.service
sudo cp "$APP_DIR/deploy/resora-tunnel.service" /etc/systemd/system/resora-tunnel.service
sudo systemctl daemon-reload
sudo systemctl enable --now resora-backend
sudo systemctl restart resora-backend

echo "Waiting for backend /healthz..."
for i in $(seq 1 15); do
  if curl -fsS http://127.0.0.1:8000/healthz >/dev/null 2>&1; then
    echo "Backend is healthy!"
    break
  fi
  sleep 1
done

sudo systemctl enable --now resora-tunnel
sudo systemctl restart resora-tunnel

echo "=== [7/7] Waiting for Cloudflare Quick Tunnel URL ==="
sleep 4
sudo journalctl -u resora-tunnel -n 50 --no-pager | grep -oE 'https://[a-zA-Z0-9-]+\.trycloudflare\.com' | tail -n 1 || true

