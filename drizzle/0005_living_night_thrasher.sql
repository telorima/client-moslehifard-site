CREATE TABLE `fact_labels` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`label_en` text NOT NULL,
	`label_fa` text NOT NULL,
	`sort_order` integer DEFAULT 0 NOT NULL,
	`visible` integer DEFAULT true NOT NULL,
	`created_at` integer DEFAULT (unixepoch()) NOT NULL,
	`updated_at` integer DEFAULT (unixepoch()) NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX `fact_labels_label_en_unique` ON `fact_labels` (`label_en`);--> statement-breakpoint
CREATE UNIQUE INDEX `fact_labels_label_fa_unique` ON `fact_labels` (`label_fa`);--> statement-breakpoint
ALTER TABLE `design_works` ADD `credits` text;--> statement-breakpoint
ALTER TABLE `media` ADD `credits` text;--> statement-breakpoint
ALTER TABLE `projects` ADD `credits` text;--> statement-breakpoint
-- THE ONE SEEDED FACT LABEL (prompt 21).
--
-- Hand-written below the generated SQL, as prompt 13 seeded `index_cards`. Lead Architect /
-- معمار ارشد is the only bilingual label pair the repository documents anywhere (the bulk
-- importer's README, whose sample sheets carry it on every project), so it is the only one
-- seeded. Every other label — Photographer, Structure, Design Team, … — is added by the
-- owner in /dashboard/fact-labels, which is what the table exists for.
--
-- `INSERT OR IGNORE`, so a database that already has a label with either text (the unique
-- indexes above) keeps it and this is a no-op rather than a constraint error.
INSERT OR IGNORE INTO `fact_labels` (`label_en`, `label_fa`, `sort_order`) VALUES ('Lead Architect', 'معمار ارشد', 0);
