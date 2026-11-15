ALTER TABLE `settings` ADD `business_tagline` text DEFAULT '' NOT NULL;--> statement-breakpoint
ALTER TABLE `settings` ADD `logo_path` text;--> statement-breakpoint
ALTER TABLE `settings` ADD `logo_position` text DEFAULT 'none' NOT NULL;--> statement-breakpoint
ALTER TABLE `settings` ADD `hide_tin` integer DEFAULT false NOT NULL;--> statement-breakpoint
ALTER TABLE `settings` ADD `hide_not_valid_note` integer DEFAULT false NOT NULL;