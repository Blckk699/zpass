CREATE TABLE `access_sessions` (
	`token` text PRIMARY KEY NOT NULL,
	`order_id` text NOT NULL,
	`expires_at` integer NOT NULL,
	FOREIGN KEY (`order_id`) REFERENCES `orders`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE TABLE `challenges` (
	`id` text PRIMARY KEY NOT NULL,
	`offer_id` text NOT NULL,
	`purpose` text NOT NULL,
	`status` text DEFAULT 'open' NOT NULL,
	`result_order_id` text,
	`reject_reason` text,
	`expires_at` integer NOT NULL,
	`created_at` integer NOT NULL,
	FOREIGN KEY (`offer_id`) REFERENCES `offers`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE TABLE `checkins` (
	`order_id` text PRIMARY KEY NOT NULL,
	`checked_at` integer NOT NULL,
	FOREIGN KEY (`order_id`) REFERENCES `orders`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE TABLE `offers` (
	`id` text PRIMARY KEY NOT NULL,
	`organizer_id` text NOT NULL,
	`type` text NOT NULL,
	`slug` text NOT NULL,
	`title` text NOT NULL,
	`description_md` text DEFAULT '' NOT NULL,
	`price_kzt` integer,
	`goal_kzt` integer,
	`capacity` integer,
	`starts_at` integer,
	`content_kind` text,
	`content_md` text,
	`content_file_path` text,
	`content_file_name` text,
	`content_url` text,
	`checker_token` text,
	`min_conf` integer DEFAULT 1 NOT NULL,
	`created_at` integer NOT NULL,
	FOREIGN KEY (`organizer_id`) REFERENCES `organizers`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE UNIQUE INDEX `offers_slug_unique` ON `offers` (`slug`);--> statement-breakpoint
CREATE TABLE `orders` (
	`id` text PRIMARY KEY NOT NULL,
	`offer_id` text NOT NULL,
	`pubkey` text NOT NULL,
	`address` text NOT NULL,
	`quote_zat` integer NOT NULL,
	`quote_rate_kzt` real NOT NULL,
	`quote_expires_at` integer NOT NULL,
	`amount_kzt` integer NOT NULL,
	`status` text DEFAULT 'awaiting' NOT NULL,
	`received_zat` integer DEFAULT 0 NOT NULL,
	`txid` text,
	`block_height` integer,
	`block_time` integer,
	`memo_pubkey_match` integer,
	`first_seen_at` integer,
	`paid_at` integer,
	`created_at` integer NOT NULL,
	FOREIGN KEY (`offer_id`) REFERENCES `offers`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE UNIQUE INDEX `orders_address_unique` ON `orders` (`address`);--> statement-breakpoint
CREATE TABLE `organizers` (
	`id` text PRIMARY KEY NOT NULL,
	`zcashme_sub` text,
	`profile_name` text NOT NULL,
	`profile_url` text,
	`ufvk` text NOT NULL,
	`birthday` integer NOT NULL,
	`zecd_wallet` text NOT NULL,
	`address_verified` integer DEFAULT false NOT NULL,
	`admin_token` text,
	`created_at` integer NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX `organizers_zcashme_sub_unique` ON `organizers` (`zcashme_sub`);--> statement-breakpoint
CREATE UNIQUE INDEX `organizers_zecd_wallet_unique` ON `organizers` (`zecd_wallet`);--> statement-breakpoint
CREATE UNIQUE INDEX `organizers_admin_token_unique` ON `organizers` (`admin_token`);--> statement-breakpoint
CREATE TABLE `spends` (
	`organizer_id` text NOT NULL,
	`txid` text NOT NULL,
	`outindex` integer NOT NULL,
	`amount_zat` integer NOT NULL,
	`block_height` integer,
	`block_time` integer,
	`offer_id` text,
	`label` text,
	`created_at` integer NOT NULL,
	PRIMARY KEY(`txid`, `outindex`),
	FOREIGN KEY (`organizer_id`) REFERENCES `organizers`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`offer_id`) REFERENCES `offers`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE TABLE `sync_state` (
	`organizer_id` text PRIMARY KEY NOT NULL,
	`last_sync_at` integer NOT NULL,
	`last_error` text,
	FOREIGN KEY (`organizer_id`) REFERENCES `organizers`(`id`) ON UPDATE no action ON DELETE no action
);
