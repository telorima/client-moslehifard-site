CREATE TABLE `home_backdrop` (
	`id` integer PRIMARY KEY NOT NULL,
	`night_image` text,
	`day_image` text,
	`created_at` integer DEFAULT (unixepoch()) NOT NULL,
	`updated_at` integer DEFAULT (unixepoch()) NOT NULL,
	CONSTRAINT "home_backdrop_singleton" CHECK("home_backdrop"."id" = 1)
);
