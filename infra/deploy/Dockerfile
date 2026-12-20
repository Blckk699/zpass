# ZPass app image (Next.js 16 + better-sqlite3). The same image runs the web app and the payment worker.
# Build context: repo root (docker compose -f docker-compose.prod.yml build).

# ---- build: full deps (incl. dev) + native toolchain for better-sqlite3 ----
FROM node:24-slim AS build
WORKDIR /app
RUN apt-get update && apt-get install -y --no-install-recommends python3 make g++ \
    && rm -rf /var/lib/apt/lists/*
COPY package.json package-lock.json ./
RUN npm ci --no-audit --no-fund
COPY . .
ENV NEXT_TELEMETRY_DISABLED=1
RUN npx next build
# Worker, bot and seed are TypeScript: bundle them to plain ESM so the runtime needs neither tsx nor dev deps.
# better-sqlite3 stays external (native addon, resolved from the pruned node_modules).
RUN npx esbuild scripts/worker.ts scripts/bot.ts scripts/seed-demo.ts --bundle --platform=node --target=node24 \
      --format=esm --external:better-sqlite3 --outdir=dist \
      --out-extension:.js=.mjs \
      "--banner:js=import { createRequire as __cr } from 'node:module'; const require = __cr(import.meta.url);"
# Drop dev deps; the compiled better-sqlite3 addon is kept.
RUN npm prune --omit=dev --no-audit --no-fund && npm cache clean --force

# ---- runtime: no compilers, non-root ----
FROM node:24-slim AS runtime
WORKDIR /app
ENV NODE_ENV=production \
    NEXT_TELEMETRY_DISABLED=1 \
    PORT=3000 \
    HOSTNAME=0.0.0.0 \
    ZPASS_DB_PATH=/data/zpass.sqlite \
    ZPASS_FILES_DIR=/data/files
COPY --from=build --chown=root:root /app/package.json /app/next.config.ts ./
COPY --from=build --chown=root:root /app/node_modules ./node_modules
COPY --from=build --chown=root:root /app/.next ./.next
COPY --from=build --chown=root:root /app/public ./public
COPY --from=build --chown=root:root /app/drizzle ./drizzle
COPY --from=build --chown=root:root /app/messages ./messages
COPY --from=build --chown=root:root /app/dist ./dist
# App code is root-owned and read-only for the runtime user; only /data (volume) and caches are writable.
RUN mkdir -p /data /app/.next/cache && chown node:node /data /app/.next/cache
USER node
VOLUME /data
EXPOSE 3000
HEALTHCHECK --interval=30s --timeout=5s --start-period=30s --retries=3 \
  CMD node -e "fetch('http://127.0.0.1:3000/').then(r=>process.exit(r.ok?0:1),()=>process.exit(1))"
CMD ["node", "node_modules/next/dist/bin/next", "start", "-p", "3000"]
