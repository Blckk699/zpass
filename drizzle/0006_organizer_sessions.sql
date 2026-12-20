CREATE TABLE `organizer_sessions` (
	`token_hash` text PRIMARY KEY NOT NULL,
	`organizer_id` text NOT NULL,
	`expires_at` integer NOT NULL,
	`created_at` integer NOT NULL,
	FOREIGN KEY (`organizer_id`) REFERENCES `organizers`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
ALTER TABLE `organizers` ADD `admin_token_hash` text;--> statement-breakpoint
CREATE UNIQUE INDEX `organizers_admin_token_hash_unique` ON `organizers` (`admin_token_hash`);