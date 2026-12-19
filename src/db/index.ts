// SQLite connection + migrations. Server-only. One shared connection per process.
import Database from "better-sqlite3";
import { drizzle } from "drizzle-orm/better-sqlite3";
import { migrate } from "drizzle-orm/better-sqlite3/migrator";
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
  return db;
}

/** Process-wide DB (survives Next.js dev hot reloads). */
export function getDb(): DB {
  if (!globalForDb.__zpassDb) globalForDb.__zpassDb = openDb();
  return globalForDb.__zpassDb;
}

export { schema };
