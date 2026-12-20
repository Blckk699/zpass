CREATE TABLE `account_sessions` (
	`token_hash` text PRIMARY KEY NOT NULL,
	`account_id` text NOT NULL,
	`expires_at` integer NOT NULL,
	`created_at` integer NOT NULL,
	FOREIGN KEY (`account_id`) REFERENCES `accounts`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE TABLE `accounts` (
	`id` text PRIMARY KEY NOT NULL,
	`nickname` text NOT NULL,
	`auth_verifier` text NOT NULL,
	`recovery_verifier` text NOT NULL,
	`wrapped_master` text NOT NULL,
	`kdf_version` integer NOT NULL,
	`vault` text,
	`vault_version` integer DEFAULT 0 NOT NULL,
	`vault_updated_at` integer,
	`created_at` integer NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX `accounts_nickname_unique` ON `accounts` (`nickname`);