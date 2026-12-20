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
  const sqlite = new Database(file);
  sqlite.pragma("journal_mode = WAL");
  sqlite.pragma("foreign_keys = ON");
  const db = drizzle(sqlite, { schema });
  migrate(db, { migrationsFolder: path.join(process.cwd(), "drizzle") });
  hashLegacyAdminTokens(sqlite);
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

/** Process-wide DB (survives Next.js dev hot reloads). */
export function getDb(): DB {
  if (!globalForDb.__zpassDb) globalForDb.__zpassDb = openDb();
  return globalForDb.__zpassDb;
}

export { schema };
