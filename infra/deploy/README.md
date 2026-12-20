# ZPass production deploy (`zpass.systm.kz`)

Layout on the server:

| What | Where |
|---|---|
| Repo (clone of `main`) | `/opt/zpass` |
| Secrets | `/opt/zpass/.env.prod` (chmod 600, never in git) |
| Compose project | `zpass` (`docker-compose.prod.yml`) — services `zecd`, `app`, `worker` |
| Data | volumes `zpass_app-data` (SQLite + course files) and `zpass_zecd-data` (wallets, keys, demo mnemonic) |
| TLS / routing | shared edge Caddy in `/opt/edge`; our block is `infra/deploy/Caddyfile.zpass` |

Nothing binds host ports. `app` joins the external network `qazmap_default` with alias `zpass`, and the edge
proxies `zpass.systm.kz` to `zpass:3000`. `zecd` (RPC 18232, health 9233) is only on the project's own network.
`app` and `worker` run the same image (`zpass-app:latest`): the web server is `next start`, the worker is
`node dist/worker.mjs` (bundled with esbuild at build time, so no tsx or dev deps in the runtime image).
SQLite migrations run automatically when the app or worker first opens the DB.

## First deploy

```sh
# 1. Code
sudo git clone https://github.com/Blckk699/zpass.git /opt/zpass
cd /opt/zpass

# 2. Secrets
cp infra/deploy/.env.prod.example .env.prod
chmod 600 .env.prod
sed -i "s/^ZECD_RPC_PASSWORD=.*/ZECD_RPC_PASSWORD=$(openssl rand -hex 32)/" .env.prod
$EDITOR .env.prod            # ZPASS_FALLBACK_RATE etc.; leave DEMO_UFVK/DEMO_BIRTHDAY empty for now

# 3. Build + start (first build ~3–5 min on 2 CPUs)
docker network inspect qazmap_default >/dev/null   # must exist (created by the edge project)
docker compose -f docker-compose.prod.yml -p zpass up -d --build
docker compose -f docker-compose.prod.yml -p zpass ps          # zecd + app healthy, worker up

# 4. Wait for zecd to catch up with the chain ("ready":true, "scan_progress":1.0)
docker compose -f docker-compose.prod.yml -p zpass exec zecd curl -s localhost:9233/readyz; echo

# 5. Seed the demo organizer + demo offers (demo-meetup, demo-course, demo-fundraiser)
sh infra/deploy/seed.sh
#   -> prints "admin link (shown once, keep it private): /login/link#k=..."
#      open https://zpass.systm.kz/login/link#k=... and confirm "Sign in" (the token stays in the URL fragment).
#   -> prints DEMO_UFVK=...; put it and the printed birthday into .env.prod (DEMO_UFVK / DEMO_BIRTHDAY).
#   The demo wallet's mnemonic is in the zecd volume: /data/demo-mnemonic.txt (testnet only).

# 6. Edge Caddy: dated backup, append our block, validate, restart (as /opt/edge comments require)
sudo cp /opt/edge/Caddyfile /opt/edge/Caddyfile.bak.$(date +%Y%m%d-%H%M%S)
cat infra/deploy/Caddyfile.zpass | sudo tee -a /opt/edge/Caddyfile >/dev/null
docker compose -f /opt/edge/compose.yml exec caddy caddy validate --config /etc/caddy/Caddyfile   # path as mounted in the edge container
docker compose -f /opt/edge/compose.yml restart caddy

# 7. Smoke test
curl -sI https://zpass.systm.kz/ | head -n 5
curl -s -o /dev/null -w '%{http_code}\n' https://zpass.systm.kz/o/demo-meetup
```

If the admin link was lost: only its SHA-256 is stored (#64), so it cannot be read back. While signed in, replace it
in /dashboard/wallet ("Private sign-in link"). If no device is signed in, clear the hash and re-run the seed, which
then prints a new link:
`docker compose -f docker-compose.prod.yml -p zpass exec app node -e "const D=require('better-sqlite3');new D('/data/zpass.sqlite').prepare(\"update organizers set admin_token_hash=null, admin_token=null where zecd_wallet='org-demo'\").run()"`, then `sh infra/deploy/seed.sh`.

## Updates

From your machine (needs ssh access; `.env.prod` must already exist on the host):

```sh
sh infra/deploy/deploy.sh <ssh-host>        # git pull --ff-only main, up -d --build, prune, ps
```

or on the server: `cd /opt/zpass && git pull --ff-only && docker compose -f docker-compose.prod.yml -p zpass up -d --build && docker image prune -f`.

The edge block only needs changing if `Caddyfile.zpass` changes.

## Backups

SQLite is in WAL mode; use its online backup instead of copying the file while the app runs:

```sh
cd /opt/zpass && mkdir -p /opt/backups/zpass && TS=$(date +%Y%m%d-%H%M%S)
# app-data: consistent SQLite snapshot + course files
docker compose -f docker-compose.prod.yml -p zpass exec -T app node -e "require('better-sqlite3')('/data/zpass.sqlite').backup('/data/backup.sqlite').then(()=>console.log('ok'))"
docker run --rm -v zpass_app-data:/data -v /opt/backups/zpass:/out debian:bookworm-slim \
  sh -c "tar czf /out/app-$TS.tgz -C /data backup.sqlite files 2>/dev/null; rm -f /data/backup.sqlite"
# zecd-data: wallets, age identity, demo mnemonic (secret! keep the archive private)
docker compose -f docker-compose.prod.yml -p zpass stop zecd
docker run --rm -v zpass_zecd-data:/data -v /opt/backups/zpass:/out debian:bookworm-slim tar czf /out/zecd-$TS.tgz -C /data .
docker compose -f docker-compose.prod.yml -p zpass start zecd
chmod 600 /opt/backups/zpass/*
```

The zecd volume can always be rebuilt from the chain (re-sync) as long as the keys (`identity.txt`, `default/`,
`demo-mnemonic.txt`) are kept; the organizer wallets in the fleet are re-registered by `seed.sh` / onboarding.

Restore: stop the stack, untar into the volume (`docker run --rm -v zpass_app-data:/data -v /opt/backups/zpass:/in debian:bookworm-slim sh -c "cd /data && tar xzf /in/app-<TS>.tgz && mv backup.sqlite zpass.sqlite && rm -f zpass.sqlite-wal zpass.sqlite-shm && chown -R 1000:1000 /data"`), start again.

## Rollback

```sh
cd /opt/zpass
git log --oneline -5
git checkout <good-sha>          # detached HEAD is fine for a rollback
docker compose -f docker-compose.prod.yml -p zpass up -d --build
# back to normal later: git checkout main && git pull --ff-only && up -d --build
```

Migrations only move forward: a rollback across a migration that changed tables needs the matching DB backup.
To take the site off the edge: remove the `zpass.systm.kz { ... }` block (or restore the dated backup) and restart caddy.
Full stop: `docker compose -f docker-compose.prod.yml -p zpass down` (keeps volumes; never add `-v` in prod).

## Resources and limits

- Memory limits: zecd 768 MB, app 768 MB, worker 256 MB (the host has ~2.5 GB free and runs other projects).
  Measured idle locally after sync: app ~70 MB, worker ~35 MB, zecd ~350 MB (Orchard proving key + wallet).
- Image sizes (linux/amd64): app ~1 GB unpacked (node:24-slim + `next` + SWC binary needed to load
  `next.config.ts`), zecd ~300 MB. Switching `next.config.ts` to `output: "standalone"` (core-owned file) would cut
  the app image by roughly 300 MB; the Dockerfile would then copy `.next/standalone` + `.next/static` + `public`
  and keep the bundled `dist/` worker with `better-sqlite3`.
- Containers: `no-new-privileges`, all capabilities dropped, app/worker read-only root fs with tmpfs for `/tmp`
  and `/app/.next/cache`; app runs as `node` (uid 1000). Logs: json-file, 20 MB × 3 per container.
- Uploads: Caddy allows 52 MB bodies (app limit 50 MB). The edge has a global `read_body 10s` timeout, so a very
  slow client may not finish a 50 MB course upload; if organizers hit that, ask the edge owner for a per-site
  override or upload smaller files.
- Privacy: the Caddy block has no access log, and the app does not log IPs. Don't add `log` to the block.
- zecd logs a warning that RPC is bound to 0.0.0.0 with a bare password: it is only reachable on the project's
  internal network (not on `qazmap_default`, no published ports).
