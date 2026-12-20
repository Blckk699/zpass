// Tables for accounts (#37). Defined here, not in src/db/schema.ts, because the schema and migrations are core-owned.
// ACCOUNT_MIGRATION_SQL is the migration proposed in the PR; tests create the tables from it.
// Once core moves these into schema.ts and generates the migration, import them from there instead.
import { integer, sqliteTable, text } from "drizzle-orm/sqlite-core";

export { accounts, accountSessions } from "@/db/schema";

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
