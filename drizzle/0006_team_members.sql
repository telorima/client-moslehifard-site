CREATE TABLE `team_members` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`name_en` text NOT NULL,
	`name_fa` text NOT NULL,
	`role_en` text DEFAULT '' NOT NULL,
	`role_fa` text DEFAULT '' NOT NULL,
	`image` text DEFAULT '' NOT NULL,
	`image_alt_en` text DEFAULT '' NOT NULL,
	`image_alt_fa` text DEFAULT '' NOT NULL,
	`sort_order` integer DEFAULT 0 NOT NULL,
	`visible` integer DEFAULT true NOT NULL,
	`created_at` integer DEFAULT (unixepoch()) NOT NULL,
	`updated_at` integer DEFAULT (unixepoch()) NOT NULL
);
