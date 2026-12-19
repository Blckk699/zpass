#!/bin/sh
# Seeds the demo organizer + demo offers into the running prod stack. Run on the server from /opt/zpass.
# Safe to re-run (the admin link is printed only when the organizer is first created).
#   sh infra/deploy/seed.sh            # project "zpass"
#   PROJECT=zpass-prod-test sh infra/deploy/seed.sh
# DEMO_UFVK / DEMO_BIRTHDAY come from the environment or .env.prod; if the UFVK is empty it is exported from
# zecd's spending wallet "default" (testnet demo wallet created on zecd's first start).
set -eu
cd "$(dirname "$0")/../.."
COMPOSE="docker compose -f docker-compose.prod.yml -p ${PROJECT:-zpass}"

envval() { [ -f .env.prod ] && sed -n "s/^$1=//p" .env.prod | tail -n 1 || true; }
ufvk="${DEMO_UFVK:-$(envval DEMO_UFVK)}"
birthday="${DEMO_BIRTHDAY:-$(envval DEMO_BIRTHDAY)}"

exported=0
if [ -z "$ufvk" ]; then
  ufvk="$($COMPOSE exec -T zecd zecd --conf /data/zecd.toml export-ufvk | tr -s ' \t\r' '\n\n\n' | grep '^uview' | head -n 1 || true)"
  [ -n "$ufvk" ] || { echo "seed: could not export a UFVK from zecd (is it up and initialised?)" >&2; exit 1; }
  exported=1
fi

$COMPOSE exec -T -e DEMO_UFVK="$ufvk" ${birthday:+-e DEMO_BIRTHDAY="$birthday"} app node dist/seed-demo.mjs

if [ "$exported" = 1 ]; then
  echo
  echo "Save the demo wallet in .env.prod so later runs are deterministic:"
  echo "  DEMO_UFVK=$ufvk"
  echo "  DEMO_BIRTHDAY=<the birthday printed above as 'registered org-demo (birthday N)'>"
fi
