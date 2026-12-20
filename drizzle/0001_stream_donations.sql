ALTER TABLE `offers` ADD `overlay_token` text;--> statement-breakpoint
CREATE UNIQUE INDEX `offers_overlay_token_unique` ON `offers` (`overlay_token`);--> statement-breakpoint
ALTER TABLE `orders` ADD `donor_message` text;--> statement-breakpoint
ALTER TABLE `orders` ADD `donor_message_hidden` integer DEFAULT false NOT NULL;