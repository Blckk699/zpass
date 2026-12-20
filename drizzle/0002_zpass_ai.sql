CREATE TABLE `ai_requests` (
	`nonce` text PRIMARY KEY NOT NULL,
	`offer_id` text NOT NULL,
	`product` text NOT NULL,
	`status` text DEFAULT 'pending' NOT NULL,
	`charged_cents` real,
	`created_at` integer NOT NULL,
	FOREIGN KEY (`offer_id`) REFERENCES `offers`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE TABLE `ai_usage` (
	`order_id` text PRIMARY KEY NOT NULL,
	`used` integer DEFAULT 0 NOT NULL,
	FOREIGN KEY (`order_id`) REFERENCES `orders`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
ALTER TABLE `offers` ADD `ai_credits` integer;