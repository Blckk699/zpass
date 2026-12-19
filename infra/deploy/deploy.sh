#!/bin/sh
# Idempotent deploy of ZPass to a host that already has /opt/zpass/.env.prod (see infra/deploy/README.md).
#   sh infra/deploy/deploy.sh <ssh-host> [branch]
# Pulls (or clones on first run) the repo into /opt/zpass, rebuilds and restarts the stack, prunes dangling
# images and prints status. Does not touch the edge Caddy.
set -eu
HOST="${1:?usage: deploy.sh <ssh-host> [branch]}"
BRANCH="${2:-main}"
REPO="${ZPASS_REPO:-https://github.com/Blckk699/zpass.git}"

ssh "$HOST" sh -s -- "$REPO" "$BRANCH" <<'REMOTE'
set -eu
REPO="$1"; BRANCH="$2"; DIR=/opt/zpass
if [ ! -d "$DIR/.git" ]; then
  git clone --branch "$BRANCH" "$REPO" "$DIR"
else
  git -C "$DIR" fetch --prune origin
  git -C "$DIR" checkout "$BRANCH"
  git -C "$DIR" pull --ff-only origin "$BRANCH"
fi
cd "$DIR"
[ -f .env.prod ] || { echo "missing $DIR/.env.prod (copy infra/deploy/.env.prod.example)" >&2; exit 1; }
docker network inspect qazmap_default >/dev/null 2>&1 || { echo "external network qazmap_default not found (edge not running?)" >&2; exit 1; }
echo "deploying $(git rev-parse --short HEAD)"
docker compose -f docker-compose.prod.yml -p zpass up -d --build --remove-orphans
docker image prune -f >/dev/null
docker compose -f docker-compose.prod.yml -p zpass ps
REMOTE
