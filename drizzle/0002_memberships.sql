CREATE TABLE `membership_entries` (
	`challenge_id` text PRIMARY KEY NOT NULL,
	`offer_id` text NOT NULL,
	`pubkey` text NOT NULL,
	`checked_at` integer NOT NULL,
	FOREIGN KEY (`challenge_id`) REFERENCES `challenges`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`offer_id`) REFERENCES `offers`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
ALTER TABLE `offers` ADD `validity_days` integer;