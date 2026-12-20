// Tables for accounts (#37). Defined here, not in src/db/schema.ts, because the schema and migrations are core-owned.
// ACCOUNT_MIGRATION_SQL is the migration proposed in the PR; tests create the tables from it.
// Once core moves these into schema.ts and generates the migration, import them from there instead.
import { integer, sqliteTable, text } from "drizzle-orm/sqlite-core";

export const accounts = sqliteTable("accounts", {
  id: text("id").primaryKey(),
  nickname: text("nickname").notNull().unique(), // normalized (lowercase); metadata, not an identity
  authVerifier: text("auth_verifier").notNull(), // hex SHA-256 of the Argon2id-derived auth key
  recoveryVerifier: text("recovery_verifier").notNull(), // hex SHA-256 of the seed-derived recovery key
  wrappedMaster: text("wrapped_master").notNull(), // AES-GCM(password wrap key, master key)
  kdfVersion: integer("kdf_version").notNull(),
  vault: text("vault"), // AES-GCM(vault key, pass list); null until the first sync
  vaultVersion: integer("vault_version").notNull().default(0),
  vaultUpdatedAt: integer("vault_updated_at"),
  createdAt: integer("created_at").notNull(),
});

export const accountSessions = sqliteTable("account_sessions", {
  tokenHash: text("token_hash").primaryKey(), // hex SHA-256 of the cookie value; the token itself is never stored
  accountId: text("account_id")
    .notNull()
    .references(() => accounts.id, { onDelete: "cascade" }),
  expiresAt: integer("expires_at").notNull(),
  createdAt: integer("created_at").notNull(),
});

export const ACCOUNT_MIGRATION_SQL = `CREATE TABLE \`accounts\` (
	\`id\` text PRIMARY KEY NOT NULL,
	\`nickname\` text NOT NULL,
	\`auth_verifier\` text NOT NULL,
	\`recovery_verifier\` text NOT NULL,
	\`wrapped_master\` text NOT NULL,
	\`kdf_version\` integer NOT NULL,
	\`vault\` text,
	\`vault_version\` integer DEFAULT 0 NOT NULL,
	\`vault_updated_at\` integer,
	\`created_at\` integer NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX \`accounts_nickname_unique\` ON \`accounts\` (\`nickname\`);
--> statement-breakpoint
CREATE TABLE \`account_sessions\` (
	\`token_hash\` text PRIMARY KEY NOT NULL,
	\`account_id\` text NOT NULL,
	\`expires_at\` integer NOT NULL,
	\`created_at\` integer NOT NULL,
	FOREIGN KEY (\`account_id\`) REFERENCES \`accounts\`(\`id\`) ON UPDATE no action ON DELETE cascade
);
`;
