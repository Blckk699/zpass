// SQLite connection + migrations. Server-only. One shared connection per process.
import Database from "better-sqlite3";
import { drizzle } from "drizzle-orm/better-sqlite3";
import { migrate } from "drizzle-orm/better-sqlite3/migrator";
import { createHash } from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import * as schema from "./schema";

export type DB = ReturnType<typeof drizzle<typeof schema>>;

const globalForDb = globalThis as unknown as { __zpassDb?: DB };

export function openDb(file = process.env.ZPASS_DB_PATH ?? "./data/zpass.sqlite"): DB {
  if (file !== ":memory:") fs.mkdirSync(path.dirname(file), { recursive: true });
  const sqlite = new Database(file, { timeout: 10_000 });
  raceSafe(() => sqlite.pragma("journal_mode = WAL"));
  sqlite.pragma("foreign_keys = ON");
  const db = drizzle(sqlite, { schema });
  raceSafe(() => migrate(db, { migrationsFolder: path.join(process.cwd(), "drizzle") }));
  raceSafe(() => hashLegacyAdminTokens(sqlite));
  return db;
}

/**
 * #64: sign-in tokens used to be stored in plaintext (organizers.admin_token). Move each one to its SHA-256 in
 * admin_token_hash and clear the plaintext. Idempotent; existing links keep working because lookups hash the token.
 */
function hashLegacyAdminTokens(sqlite: Database.Database) {
  const rows = sqlite.prepare("SELECT id, admin_token AS t FROM organizers WHERE admin_token IS NOT NULL").all() as { id: string; t: string }[];
  if (!rows.length) return;
  const upd = sqlite.prepare("UPDATE organizers SET admin_token_hash = ?, admin_token = NULL WHERE id = ?");
  sqlite.transaction(() => {
    for (const r of rows) upd.run(createHash("sha256").update(r.t).digest("hex"), r.id);
  })();
}

// app, worker and bot share one file and all open it (and migrate) at the same moment on deploy. A process that
// loses the race gets SQLITE_BUSY (a read-then-write transaction is not covered by the busy timeout) or, when it
// read the list of applied migrations just before a neighbour committed them, "table ... already exists".
// The migration transaction rolls back whole and applied migrations are skipped, so trying again is safe.
function raceSafe(run: () => unknown) {
  for (let attempt = 1; ; attempt++) {
    try {
      run();
      return;
    } catch (e) {
      // drizzle wraps the driver error: the SQLite code and message may be on its cause
      const err = e as { code?: string; message?: string; cause?: { code?: string; message?: string } };
      const code = err.code ?? err.cause?.code ?? "";
      const msg = err.cause?.message ?? err.message ?? "";
      const lostRace = code.startsWith("SQLITE_BUSY") || code.startsWith("SQLITE_LOCKED") || /already exists|duplicate column/.test(msg);
      if (!lostRace || attempt >= 50) throw e;
      Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, 100 + Math.random() * 200);
    }
  }
}

/** Process-wide DB (survives Next.js dev hot reloads). */
export function getDb(): DB {
  if (!globalForDb.__zpassDb) globalForDb.__zpassDb = openDb();
  return globalForDb.__zpassDb;
}

export { schema };
