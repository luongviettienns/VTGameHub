#!/usr/bin/env bash
# All-in-one VTGameHub setup/update for Oracle Cloud Always Free (Ubuntu 22.04/24.04, arm64 or amd64).
# Usage: sudo bash deploy/setup-oracle.sh <domain> [repo_url] [branch]
set -euo pipefail

DOMAIN="${1:-}"
REPO_URL="${2:-https://github.com/luongviettienns/VTGameHub.git}"
BRANCH="${3:-codex/railway-free}"
APP_DIR="/opt/vtgamehub/current"

if [[ $EUID -ne 0 ]]; then
  echo "Run with sudo: sudo bash $0 <domain>" >&2
  exit 1
fi
if [[ -z "$DOMAIN" || "$DOMAIN" == *"://"* || "$DOMAIN" == *"/"* || "$DOMAIN" == *" "* ]]; then
  echo "Usage: sudo bash $0 game.example.org [repo_url] [branch]" >&2
  echo "Pass bare domain only (no https://, no trailing /)." >&2
  exit 1
fi

export DEBIAN_FRONTEND=noninteractive
apt-get update -y
apt-get install -y curl ca-certificates gnupg git debian-keyring debian-archive-keyring apt-transport-https

# 1. Node.js 24 LTS (supports both arm64 A1.Flex and amd64 E2.1.Micro)
NODE_MAJOR="$(node -p 'process.versions.node.split(".")[0]' 2>/dev/null || echo 0)"
if [[ "$NODE_MAJOR" -lt 24 ]]; then
  curl -fsSL https://deb.nodesource.com/setup_24.x | bash -
  apt-get install -y nodejs
fi
echo "Node: $(node -v)"

# 2. Caddy (official apt repo, auto HTTPS + WSS)
if ! command -v caddy >/dev/null 2>&1; then
  curl -1sLf 'https://dl.cloudsmith.io/public/caddy/stable/gpg.key' | gpg --dearmor --yes -o /usr/share/keyrings/caddy-stable-archive-keyring.gpg
  curl -1sLf 'https://dl.cloudsmith.io/public/caddy/stable/debian.deb.txt' > /etc/apt/sources.list.d/caddy-stable.list
  apt-get update -y
  apt-get install -y caddy
fi

# 3. 1 GB swap guard on low-RAM instances (e.g. E2.1.Micro 1 GB)
MEM_KB="$(awk '/MemTotal/ {print $2}' /proc/meminfo)"
if [[ "$MEM_KB" -lt 2000000 && ! -f /swapfile ]] && [[ -z "$(swapon --show)" ]]; then
  fallocate -l 1G /swapfile || dd if=/dev/zero of=/swapfile bs=1M count=1024
  chmod 600 /swapfile
  mkswap /swapfile
  swapon /swapfile
  grep -q '^/swapfile ' /etc/fstab || echo '/swapfile none swap sw 0 0' >> /etc/fstab
fi

# 4. Clone or update app (SQLite stays outside APP_DIR at /var/lib/vtgamehub/rooms.sqlite)
mkdir -p /opt/vtgamehub
if [[ -d "$APP_DIR/.git" ]]; then
  git -C "$APP_DIR" fetch origin "$BRANCH"
  git -C "$APP_DIR" checkout -B "$BRANCH" "origin/$BRANCH"
  git -C "$APP_DIR" reset --hard "origin/$BRANCH"
else
  git clone --branch "$BRANCH" --single-branch "$REPO_URL" "$APP_DIR"
fi
npm --prefix "$APP_DIR" ci --omit=dev

# 5. Environment & systemd service (reuses repo deploy/vtgamehub.service)
NODE_BIN="$(command -v node)"
umask 027
printf 'PUBLIC_ORIGIN=https://%s\n' "$DOMAIN" > /etc/vtgamehub.env
sed "s|^ExecStart=.*|ExecStart=${NODE_BIN} games/ember/server.cjs|" \
  "$APP_DIR/deploy/vtgamehub.service" > /etc/systemd/system/vtgamehub.service

# 6. Caddy reverse proxy (reuses repo deploy/Caddyfile)
cp "$APP_DIR/deploy/Caddyfile" /etc/caddy/Caddyfile
mkdir -p /etc/systemd/system/caddy.service.d
printf '[Service]\nEnvironment=VT_DOMAIN=%s\n' "$DOMAIN" > /etc/systemd/system/caddy.service.d/vtgamehub.conf
VT_DOMAIN="$DOMAIN" caddy validate --config /etc/caddy/Caddyfile

# 7. Open HTTP/HTTPS on OS firewall without touching SSH (port 22)
if command -v ufw >/dev/null 2>&1 && ufw status | grep -q 'Status: active'; then
  ufw allow 80/tcp
  ufw allow 443/tcp
  ufw allow 443/udp
elif command -v iptables >/dev/null 2>&1; then
  for proto_port in "tcp:80" "tcp:443" "udp:443"; do
    proto="${proto_port%:*}"
    port="${proto_port#*:}"
    if ! iptables -C INPUT -p "$proto" --dport "$port" -j ACCEPT 2>/dev/null; then
      iptables -I INPUT 1 -p "$proto" --dport "$port" -j ACCEPT
    fi
  done
  if command -v netfilter-persistent >/dev/null 2>&1; then
    netfilter-persistent save
  elif command -v iptables-save >/dev/null 2>&1 && [[ -d /etc/iptables ]]; then
    iptables-save > /etc/iptables/rules.v4
  fi
fi

# 8. Start/restart services and verify local health endpoint
systemctl daemon-reload
systemctl enable --now vtgamehub caddy
systemctl restart vtgamehub caddy

for _ in $(seq 1 15); do
  if curl -fsS http://127.0.0.1:4173/healthz >/dev/null; then
    break
  fi
  sleep 1
done

curl -fsS http://127.0.0.1:4173/healthz
echo ""
echo "DONE. Next:"
echo "  1) Oracle VCN Security List -> Ingress: allow TCP 80, TCP 443 (and optional UDP 443)."
echo "  2) Ensure DNS A record for ${DOMAIN} points to this VM's public IP."
echo "  3) Check: curl -fsS https://${DOMAIN}/healthz"
echo "  4) Open:  https://${DOMAIN}/"
