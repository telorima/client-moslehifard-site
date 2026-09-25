CREATE TABLE `filter_axes` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`subject` text NOT NULL,
	`key` text NOT NULL,
	`label_en` text NOT NULL,
	`label_fa` text NOT NULL,
	`kind` text NOT NULL,
	`required` integer DEFAULT false NOT NULL,
	`sort_order` integer DEFAULT 0 NOT NULL,
	`visible` integer DEFAULT true NOT NULL,
	`created_at` integer DEFAULT (unixepoch()) NOT NULL,
	`updated_at` integer DEFAULT (unixepoch()) NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX `filter_axes_identity_unique` ON `filter_axes` (`subject`,`key`);--> statement-breakpoint
DROP INDEX "design_works_slug_unique";--> statement-breakpoint
DROP INDEX "fact_labels_label_en_unique";--> statement-breakpoint
DROP INDEX "fact_labels_label_fa_unique";--> statement-breakpoint
DROP INDEX "media_slug_unique";--> statement-breakpoint
DROP INDEX "projects_slug_unique";--> statement-breakpoint
DROP INDEX "taxonomy_terms_identity_unique";--> statement-breakpoint
ALTER TABLE `design_works` ALTER COLUMN "category" TO "category" text NOT NULL DEFAULT '';--> statement-breakpoint
CREATE UNIQUE INDEX `design_works_slug_unique` ON `design_works` (`slug`);--> statement-breakpoint
CREATE UNIQUE INDEX `fact_labels_label_en_unique` ON `fact_labels` (`label_en`);--> statement-breakpoint
CREATE UNIQUE INDEX `fact_labels_label_fa_unique` ON `fact_labels` (`label_fa`);--> statement-breakpoint
CREATE UNIQUE INDEX `media_slug_unique` ON `media` (`slug`);--> statement-breakpoint
CREATE UNIQUE INDEX `projects_slug_unique` ON `projects` (`slug`);--> statement-breakpoint
CREATE UNIQUE INDEX `taxonomy_terms_identity_unique` ON `taxonomy_terms` (`subject`,`axis`,`value`);--> statement-breakpoint
ALTER TABLE `design_works` ALTER COLUMN "year" TO "year" integer NOT NULL DEFAULT 0;--> statement-breakpoint
ALTER TABLE `design_works` ALTER COLUMN "status" TO "status" text NOT NULL DEFAULT '';--> statement-breakpoint
ALTER TABLE `design_works` ALTER COLUMN "client_en" TO "client_en" text NOT NULL DEFAULT '';--> statement-breakpoint
ALTER TABLE `design_works` ALTER COLUMN "client_fa" TO "client_fa" text NOT NULL DEFAULT '';--> statement-breakpoint
ALTER TABLE `design_works` ALTER COLUMN "scope_en" TO "scope_en" text NOT NULL DEFAULT '';--> statement-breakpoint
ALTER TABLE `design_works` ALTER COLUMN "scope_fa" TO "scope_fa" text NOT NULL DEFAULT '';--> statement-breakpoint
ALTER TABLE `design_works` ALTER COLUMN "materials_en" TO "materials_en" text NOT NULL DEFAULT '';--> statement-breakpoint
ALTER TABLE `design_works` ALTER COLUMN "materials_fa" TO "materials_fa" text NOT NULL DEFAULT '';--> statement-breakpoint
ALTER TABLE `design_works` ALTER COLUMN "team_en" TO "team_en" text NOT NULL DEFAULT '[]';--> statement-breakpoint
ALTER TABLE `design_works` ALTER COLUMN "team_fa" TO "team_fa" text NOT NULL DEFAULT '[]';--> statement-breakpoint
ALTER TABLE `design_works` ALTER COLUMN "facts_en" TO "facts_en" text NOT NULL DEFAULT '[]';--> statement-breakpoint
ALTER TABLE `design_works` ALTER COLUMN "facts_fa" TO "facts_fa" text NOT NULL DEFAULT '[]';--> statement-breakpoint
ALTER TABLE `design_works` ADD `filters` text;--> statement-breakpoint
ALTER TABLE `media` ALTER COLUMN "type" TO "type" text NOT NULL DEFAULT '';--> statement-breakpoint
ALTER TABLE `media` ALTER COLUMN "year" TO "year" integer NOT NULL DEFAULT 0;--> statement-breakpoint
ALTER TABLE `media` ALTER COLUMN "outlet_en" TO "outlet_en" text NOT NULL DEFAULT '';--> statement-breakpoint
ALTER TABLE `media` ALTER COLUMN "outlet_fa" TO "outlet_fa" text NOT NULL DEFAULT '';--> statement-breakpoint
ALTER TABLE `media` ALTER COLUMN "facts_en" TO "facts_en" text NOT NULL DEFAULT '[]';--> statement-breakpoint
ALTER TABLE `media` ALTER COLUMN "facts_fa" TO "facts_fa" text NOT NULL DEFAULT '[]';--> statement-breakpoint
ALTER TABLE `media` ADD `filters` text;--> statement-breakpoint
ALTER TABLE `projects` ALTER COLUMN "types" TO "types" text NOT NULL DEFAULT '[]';--> statement-breakpoint
ALTER TABLE `projects` ALTER COLUMN "status" TO "status" text NOT NULL DEFAULT '';--> statement-breakpoint
ALTER TABLE `projects` ALTER COLUMN "scale" TO "scale" text NOT NULL DEFAULT '';--> statement-breakpoint
ALTER TABLE `projects` ALTER COLUMN "year" TO "year" integer NOT NULL DEFAULT 0;--> statement-breakpoint
ALTER TABLE `projects` ALTER COLUMN "area" TO "area" text NOT NULL DEFAULT '';--> statement-breakpoint
ALTER TABLE `projects` ALTER COLUMN "location_en" TO "location_en" text NOT NULL DEFAULT '';--> statement-breakpoint
ALTER TABLE `projects` ALTER COLUMN "location_fa" TO "location_fa" text NOT NULL DEFAULT '';--> statement-breakpoint
ALTER TABLE `projects` ALTER COLUMN "client_en" TO "client_en" text NOT NULL DEFAULT '';--> statement-breakpoint
ALTER TABLE `projects` ALTER COLUMN "client_fa" TO "client_fa" text NOT NULL DEFAULT '';--> statement-breakpoint
ALTER TABLE `projects` ADD `filters` text;--> statement-breakpoint
-- ═══ HAND-WRITTEN BELOW THIS LINE (prompt 24) ═══════════════════════════════════
--
-- Everything above is `npm run db:generate` output, with ONE line removed: drizzle-kit
-- (dialect `turso`) emitted `DROP INDEX "filter_axes_identity_unique"` among the drops it
-- makes before an `ALTER COLUMN`, and never re-created it — the identity index of the table
-- this migration creates would have been gone. The `ALTER COLUMN … TO …` statements are
-- libSQL's in-place column change (they give the retired columns a DEFAULT, AGENTS.md D3):
-- libSQL rewrites the column's definition and copies no row, so there is no table rebuild to
-- check. Verified on a copy of the dev database: every row, every column, every index kept.
--
-- The rest, in order: seed the axes; seed the fact labels; PREPEND the retired fixed fields to
-- every record's fact rows; backfill every record's `filters` from its retired columns. The
-- last two are guarded by `filters IS NULL`, so running them twice changes nothing — and the
-- credits run FIRST, because the backfill is what clears the guard.
--
-- (No statement ends on a comment alone: libSQL refuses an empty statement with "not an
-- error", which fails the whole migration.)
--
-- 1. THE AXES, labels verbatim from `filter.*` in the message catalogs. Every one is
-- required, because every one was required before. The keys are today's URL parameters —
-- design's `category` and media's `type` (the old `DESIGN_FACET` / `MEDIA_FACET`) — so every
-- filtered link that exists keeps working.
INSERT OR IGNORE INTO `filter_axes` (`subject`, `key`, `label_en`, `label_fa`, `kind`, `required`, `sort_order`) VALUES
  ('project', 'type', 'Type', 'نوع', 'multi', 1, 0),
  ('project', 'status', 'Status', 'وضعیت', 'single', 1, 1),
  ('project', 'scale', 'Scale', 'مقیاس', 'single', 1, 2),
  ('project', 'year', 'Year', 'سال', 'year', 1, 3),
  ('design', 'category', 'Category', 'دسته', 'single', 1, 0),
  ('design', 'status', 'Status', 'وضعیت', 'single', 1, 1),
  ('design', 'year', 'Year', 'سال', 'year', 1, 2),
  ('media', 'type', 'Kind', 'گونه', 'single', 1, 0),
  ('media', 'year', 'Year', 'سال', 'year', 1, 1);
--> statement-breakpoint
-- 2. THE FACT LABELS. The fixed fields' labels verbatim from `spec.*` in the catalogs, then
-- the credit labels the 32 imported project descriptions use (the prompt-21 dry run). Lead
-- Architect / معمار ارشد is migration 0005's. `INSERT OR IGNORE`: a database that already has
-- a label with either text keeps it (the unique indexes), and the lookups below find it by
-- either text. Each goes last in the list.
INSERT OR IGNORE INTO `fact_labels` (`label_en`, `label_fa`, `sort_order`) VALUES ('Location', 'موقعیت', (SELECT COALESCE(MAX(`sort_order`), -1) + 1 FROM `fact_labels`));
--> statement-breakpoint
INSERT OR IGNORE INTO `fact_labels` (`label_en`, `label_fa`, `sort_order`) VALUES ('Area', 'مساحت', (SELECT COALESCE(MAX(`sort_order`), -1) + 1 FROM `fact_labels`));
--> statement-breakpoint
INSERT OR IGNORE INTO `fact_labels` (`label_en`, `label_fa`, `sort_order`) VALUES ('Client', 'کارفرما', (SELECT COALESCE(MAX(`sort_order`), -1) + 1 FROM `fact_labels`));
--> statement-breakpoint
INSERT OR IGNORE INTO `fact_labels` (`label_en`, `label_fa`, `sort_order`) VALUES ('Scope', 'شرح خدمات', (SELECT COALESCE(MAX(`sort_order`), -1) + 1 FROM `fact_labels`));
--> statement-breakpoint
INSERT OR IGNORE INTO `fact_labels` (`label_en`, `label_fa`, `sort_order`) VALUES ('Materials', 'مصالح', (SELECT COALESCE(MAX(`sort_order`), -1) + 1 FROM `fact_labels`));
--> statement-breakpoint
INSERT OR IGNORE INTO `fact_labels` (`label_en`, `label_fa`, `sort_order`) VALUES ('Outlet', 'منبع', (SELECT COALESCE(MAX(`sort_order`), -1) + 1 FROM `fact_labels`));
--> statement-breakpoint
INSERT OR IGNORE INTO `fact_labels` (`label_en`, `label_fa`, `sort_order`) VALUES ('Author', 'نویسنده', (SELECT COALESCE(MAX(`sort_order`), -1) + 1 FROM `fact_labels`));
--> statement-breakpoint
INSERT OR IGNORE INTO `fact_labels` (`label_en`, `label_fa`, `sort_order`) VALUES ('Presentation Architect', 'معمار ارائه', (SELECT COALESCE(MAX(`sort_order`), -1) + 1 FROM `fact_labels`));
--> statement-breakpoint
INSERT OR IGNORE INTO `fact_labels` (`label_en`, `label_fa`, `sort_order`) VALUES ('Design Team', 'تیم طراحی', (SELECT COALESCE(MAX(`sort_order`), -1) + 1 FROM `fact_labels`));
--> statement-breakpoint
INSERT OR IGNORE INTO `fact_labels` (`label_en`, `label_fa`, `sort_order`) VALUES ('Construction Developer', 'ساخت', (SELECT COALESCE(MAX(`sort_order`), -1) + 1 FROM `fact_labels`));
--> statement-breakpoint
INSERT OR IGNORE INTO `fact_labels` (`label_en`, `label_fa`, `sort_order`) VALUES ('Supervision', 'نظارت', (SELECT COALESCE(MAX(`sort_order`), -1) + 1 FROM `fact_labels`));
--> statement-breakpoint
INSERT OR IGNORE INTO `fact_labels` (`label_en`, `label_fa`, `sort_order`) VALUES ('Mechanical Consultant', 'تاسیسات مکانیکی', (SELECT COALESCE(MAX(`sort_order`), -1) + 1 FROM `fact_labels`));
--> statement-breakpoint
INSERT OR IGNORE INTO `fact_labels` (`label_en`, `label_fa`, `sort_order`) VALUES ('Structure', 'سازه', (SELECT COALESCE(MAX(`sort_order`), -1) + 1 FROM `fact_labels`));
--> statement-breakpoint
-- 3. THE FIXED FIELDS BECOME FACT ROWS, PREPENDED, so the facts table keeps its old order:
-- the fixed rows first, then whatever fact rows the record already had, in their order. A
-- row whose value is empty on BOTH sides is skipped; one empty side is allowed (D1).
-- Area has one column: `valueEn` is it as stored, `valueFa` the same string with Persian
-- digits — what `num()` showed on /fa — so "927.50 m²" is "۹۲۷.۵۰ m²" there.
UPDATE `projects` SET `credits` = (
  SELECT json_group_array(json(`item`)) FROM (
    SELECT 0 AS `pos`, json_object('labelId', (SELECT `id` FROM `fact_labels` WHERE `label_en` = 'Location' OR `label_fa` = 'موقعیت' ORDER BY `label_en` = 'Location' DESC LIMIT 1), 'valueEn', `projects`.`location_en`, 'valueFa', `projects`.`location_fa`) AS `item`
      WHERE trim(`projects`.`location_en`) <> '' OR trim(`projects`.`location_fa`) <> ''
    UNION ALL
    SELECT 1 AS `pos`, json_object('labelId', (SELECT `id` FROM `fact_labels` WHERE `label_en` = 'Area' OR `label_fa` = 'مساحت' ORDER BY `label_en` = 'Area' DESC LIMIT 1), 'valueEn', `projects`.`area`, 'valueFa', replace(replace(replace(replace(replace(replace(replace(replace(replace(replace(`projects`.`area`, '0', '۰'), '1', '۱'), '2', '۲'), '3', '۳'), '4', '۴'), '5', '۵'), '6', '۶'), '7', '۷'), '8', '۸'), '9', '۹')) AS `item`
      WHERE trim(`projects`.`area`) <> '' OR trim(replace(replace(replace(replace(replace(replace(replace(replace(replace(replace(`projects`.`area`, '0', '۰'), '1', '۱'), '2', '۲'), '3', '۳'), '4', '۴'), '5', '۵'), '6', '۶'), '7', '۷'), '8', '۸'), '9', '۹')) <> ''
    UNION ALL
    SELECT 2 AS `pos`, json_object('labelId', (SELECT `id` FROM `fact_labels` WHERE `label_en` = 'Client' OR `label_fa` = 'کارفرما' ORDER BY `label_en` = 'Client' DESC LIMIT 1), 'valueEn', `projects`.`client_en`, 'valueFa', `projects`.`client_fa`) AS `item`
      WHERE trim(`projects`.`client_en`) <> '' OR trim(`projects`.`client_fa`) <> ''
    UNION ALL
    SELECT 3 + `key`, `value` FROM json_each(CASE WHEN json_valid(`projects`.`credits`) AND json_type(`projects`.`credits`) = 'array' THEN `projects`.`credits` ELSE '[]' END)
    ORDER BY `pos`
  )
)
WHERE `filters` IS NULL;
--> statement-breakpoint
-- A design work's team is a list per locale, joined with the separator `list()` uses there.
UPDATE `design_works` SET `credits` = (
  SELECT json_group_array(json(`item`)) FROM (
    SELECT 0 AS `pos`, json_object('labelId', (SELECT `id` FROM `fact_labels` WHERE `label_en` = 'Client' OR `label_fa` = 'کارفرما' ORDER BY `label_en` = 'Client' DESC LIMIT 1), 'valueEn', `design_works`.`client_en`, 'valueFa', `design_works`.`client_fa`) AS `item`
      WHERE trim(`design_works`.`client_en`) <> '' OR trim(`design_works`.`client_fa`) <> ''
    UNION ALL
    SELECT 1 AS `pos`, json_object('labelId', (SELECT `id` FROM `fact_labels` WHERE `label_en` = 'Scope' OR `label_fa` = 'شرح خدمات' ORDER BY `label_en` = 'Scope' DESC LIMIT 1), 'valueEn', `design_works`.`scope_en`, 'valueFa', `design_works`.`scope_fa`) AS `item`
      WHERE trim(`design_works`.`scope_en`) <> '' OR trim(`design_works`.`scope_fa`) <> ''
    UNION ALL
    SELECT 2 AS `pos`, json_object('labelId', (SELECT `id` FROM `fact_labels` WHERE `label_en` = 'Materials' OR `label_fa` = 'مصالح' ORDER BY `label_en` = 'Materials' DESC LIMIT 1), 'valueEn', `design_works`.`materials_en`, 'valueFa', `design_works`.`materials_fa`) AS `item`
      WHERE trim(`design_works`.`materials_en`) <> '' OR trim(`design_works`.`materials_fa`) <> ''
    UNION ALL
    SELECT 3 AS `pos`, json_object('labelId', (SELECT `id` FROM `fact_labels` WHERE `label_en` = 'Design Team' OR `label_fa` = 'تیم طراحی' ORDER BY `label_en` = 'Design Team' DESC LIMIT 1), 'valueEn', COALESCE((SELECT group_concat(`value`, ', ') FROM json_each(CASE WHEN json_valid(`design_works`.`team_en`) AND json_type(`design_works`.`team_en`) = 'array' THEN `design_works`.`team_en` ELSE '[]' END)), ''), 'valueFa', COALESCE((SELECT group_concat(`value`, '، ') FROM json_each(CASE WHEN json_valid(`design_works`.`team_fa`) AND json_type(`design_works`.`team_fa`) = 'array' THEN `design_works`.`team_fa` ELSE '[]' END)), '')) AS `item`
      WHERE trim(COALESCE((SELECT group_concat(`value`, ', ') FROM json_each(CASE WHEN json_valid(`design_works`.`team_en`) AND json_type(`design_works`.`team_en`) = 'array' THEN `design_works`.`team_en` ELSE '[]' END)), '')) <> '' OR trim(COALESCE((SELECT group_concat(`value`, '، ') FROM json_each(CASE WHEN json_valid(`design_works`.`team_fa`) AND json_type(`design_works`.`team_fa`) = 'array' THEN `design_works`.`team_fa` ELSE '[]' END)), '')) <> ''
    UNION ALL
    SELECT 4 + `key`, `value` FROM json_each(CASE WHEN json_valid(`design_works`.`credits`) AND json_type(`design_works`.`credits`) = 'array' THEN `design_works`.`credits` ELSE '[]' END)
    ORDER BY `pos`
  )
)
WHERE `filters` IS NULL;
--> statement-breakpoint
-- A media entry's author is nullable (an award has no byline).
UPDATE `media` SET `credits` = (
  SELECT json_group_array(json(`item`)) FROM (
    SELECT 0 AS `pos`, json_object('labelId', (SELECT `id` FROM `fact_labels` WHERE `label_en` = 'Outlet' OR `label_fa` = 'منبع' ORDER BY `label_en` = 'Outlet' DESC LIMIT 1), 'valueEn', `media`.`outlet_en`, 'valueFa', `media`.`outlet_fa`) AS `item`
      WHERE trim(`media`.`outlet_en`) <> '' OR trim(`media`.`outlet_fa`) <> ''
    UNION ALL
    SELECT 1 AS `pos`, json_object('labelId', (SELECT `id` FROM `fact_labels` WHERE `label_en` = 'Author' OR `label_fa` = 'نویسنده' ORDER BY `label_en` = 'Author' DESC LIMIT 1), 'valueEn', COALESCE(`media`.`author_en`, ''), 'valueFa', COALESCE(`media`.`author_fa`, '')) AS `item`
      WHERE trim(COALESCE(`media`.`author_en`, '')) <> '' OR trim(COALESCE(`media`.`author_fa`, '')) <> ''
    UNION ALL
    SELECT 2 + `key`, `value` FROM json_each(CASE WHEN json_valid(`media`.`credits`) AND json_type(`media`.`credits`) = 'array' THEN `media`.`credits` ELSE '[]' END)
    ORDER BY `pos`
  )
)
WHERE `filters` IS NULL;
--> statement-breakpoint
-- 4. THE BACKFILL: every record's `filters` from its retired columns. An empty value is an
-- empty list, never `[""]`; a `types` that is not a JSON array reads as none.
UPDATE `projects` SET `filters` = json_object(
  'type', CASE WHEN json_valid(`types`) AND json_type(`types`) = 'array' THEN json(`types`) ELSE json_array() END,
  'status', CASE WHEN trim(`status`) <> '' THEN json_array(`status`) ELSE json_array() END,
  'scale', CASE WHEN trim(`scale`) <> '' THEN json_array(`scale`) ELSE json_array() END,
  'year', CASE WHEN `year` > 0 THEN json_array(CAST(`year` AS TEXT)) ELSE json_array() END
) WHERE `filters` IS NULL;
--> statement-breakpoint
UPDATE `design_works` SET `filters` = json_object(
  'category', CASE WHEN trim(`category`) <> '' THEN json_array(`category`) ELSE json_array() END,
  'status', CASE WHEN trim(`status`) <> '' THEN json_array(`status`) ELSE json_array() END,
  'year', CASE WHEN `year` > 0 THEN json_array(CAST(`year` AS TEXT)) ELSE json_array() END
) WHERE `filters` IS NULL;
--> statement-breakpoint
UPDATE `media` SET `filters` = json_object(
  'type', CASE WHEN trim(`type`) <> '' THEN json_array(`type`) ELSE json_array() END,
  'year', CASE WHEN `year` > 0 THEN json_array(CAST(`year` AS TEXT)) ELSE json_array() END
) WHERE `filters` IS NULL;
