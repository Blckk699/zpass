CREATE TABLE `tg_chats` (
	`offer_id` text PRIMARY KEY NOT NULL,
	`chat_id` text NOT NULL,
	`chat_title` text,
	`linked_at` integer NOT NULL,
	FOREIGN KEY (`offer_id`) REFERENCES `offers`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE TABLE `tg_joins` (
	`id` text PRIMARY KEY NOT NULL,
	`offer_id` text NOT NULL,
	`tg_user_id` text NOT NULL,
	`status` text DEFAULT 'open' NOT NULL,
	`reject_reason` text,
	`order_id` text,
	`invite_sent_at` integer,
	`expires_at` integer NOT NULL,
	`created_at` integer NOT NULL,
	FOREIGN KEY (`offer_id`) REFERENCES `offers`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE TABLE `tg_link_codes` (
	`code` text PRIMARY KEY NOT NULL,
	`kind` text NOT NULL,
	`organizer_id` text NOT NULL,
	`offer_id` text,
	`expires_at` integer NOT NULL,
	`used_at` integer,
	`created_at` integer NOT NULL,
	FOREIGN KEY (`organizer_id`) REFERENCES `organizers`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`offer_id`) REFERENCES `offers`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE TABLE `tg_organizer_users` (
	`tg_user_id` text PRIMARY KEY NOT NULL,
	`organizer_id` text NOT NULL,
	`linked_at` integer NOT NULL,
	FOREIGN KEY (`organizer_id`) REFERENCES `organizers`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE TABLE `tg_pass_bindings` (
	`pass_fingerprint` text PRIMARY KEY NOT NULL,
	`offer_id` text NOT NULL,
	`tg_user_id` text NOT NULL,
	`bound_at` integer NOT NULL,
	FOREIGN KEY (`offer_id`) REFERENCES `offers`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE TABLE `tg_request_slots` (
	`request_id` text NOT NULL,
	`idx` integer NOT NULL,
	`address` text,
	`quote_zat` integer,
	`rate_kzt` real,
	`status` text DEFAULT 'open' NOT NULL,
	`received_zat` integer DEFAULT 0 NOT NULL,
	`claimed_at` integer,
	`paid_at` integer,
	`notified_at` integer,
	PRIMARY KEY(`request_id`, `idx`),
	FOREIGN KEY (`request_id`) REFERENCES `tg_requests`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE UNIQUE INDEX `tg_request_slots_address_unique` ON `tg_request_slots` (`address`);--> statement-breakpoint
CREATE TABLE `tg_requests` (
	`id` text PRIMARY KEY NOT NULL,
	`organizer_id` text NOT NULL,
	`tg_user_id` text NOT NULL,
	`currency` text NOT NULL,
	`amount_kzt` integer,
	`amount_zat` integer,
	`note` text DEFAULT '' NOT NULL,
	`parts` integer DEFAULT 1 NOT NULL,
	`created_at` integer NOT NULL,
	FOREIGN KEY (`organizer_id`) REFERENCES `organizers`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE TABLE `tg_state` (
	`key` text PRIMARY KEY NOT NULL,
	`value` text NOT NULL,
	`updated_at` integer NOT NULL
);
