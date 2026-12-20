// Payment worker (ticket #2): syncs every organizer wallet every ZPASS_WORKER_INTERVAL_MS (default 10 s).
// The API also syncs lazily on GET /api/orders/:id, so the worker mainly keeps statuses fresh for pages
// nobody is watching (dashboards, fundraiser feeds, check-in). Usage: npm run worker
import { syncAll } from "../src/lib/sync";
import { cleanup } from "../src/lib/cleanup";
import { sweepOrphanFiles } from "../src/app/course/_lib/upload";

const INTERVAL_MS = Number(process.env.ZPASS_WORKER_INTERVAL_MS) || 10_000;
const CLEANUP_EVERY_MS = 60 * 60 * 1000; // #63: stale orders, challenges, sessions, Telegram rows
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

let running = true;
for (const sig of ["SIGINT", "SIGTERM"] as const) process.on(sig, () => (running = false));

async function main() {
  console.log(`worker: syncing every ${INTERVAL_MS / 1000}s`);
  let lastCleanup = 0;
  while (running) {
    const t0 = Date.now();
    if (t0 - lastCleanup >= CLEANUP_EVERY_MS) {
      lastCleanup = t0;
      try {
        const r = { ...cleanup(), files: sweepOrphanFiles() };
        const removed = Object.entries(r).filter(([, n]) => n > 0);
        if (removed.length) console.log(`worker: cleanup removed ${removed.map(([k, n]) => `${n} ${k}`).join(", ")}`);
      } catch (e) {
        console.error("worker: cleanup failed:", e instanceof Error ? e.message : e);
      }
    }
    try {
      const { results, errors } = await syncAll();
      const updated = results.reduce((s, r) => s + r.ordersUpdated, 0);
      if (updated) console.log(`worker: ${updated} order(s) updated`);
      for (const e of errors) console.error(`worker: organizer ${e.organizerId}: ${e.error}`);
    } catch (e) {
      console.error("worker: pass failed:", e instanceof Error ? e.message : e);
    }
    await sleep(Math.max(1000, INTERVAL_MS - (Date.now() - t0)));
  }
}

main();
