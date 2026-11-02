// src/common/services/schema.ts
/**
 * The libSQL/SQLite table definitions — the shape of the database, and nothing else.
 *
 * This module is deliberately import-light (`drizzle-orm/sqlite-core` only): it is read
 * by `db.ts`, by every repository, by `drizzle-kit generate` and by the seed script,
 * which runs outside Next entirely. Anything else added here would be dragged into all
 * four.
 *
 * ─── BILINGUAL COLUMNS, NOT A TRANSLATIONS TABLE ──────────────────────────────────
 * Every translated field is a PAIR of columns on one row (`title_en`, `title_fa`), per
 * the decision recorded in AGENTS.md. The legacy site merged an English record with a
 * Persian overlay at render time (`legacy/js/core/i18n.js:154`), so English and Persian
 * were always one logical record; a join table would model a relationship that does not
 * exist, and would make every read a join for a site where both locales are always
 * authored together.
 *
 * ─── TAXONOMY VALUES ARE NOT TRANSLATED HERE ──────────────────────────────────────
 * `status`, `scale`, `types`, `category` and media `type` are single canonical English
 * columns. Their Persian is a UI dictionary, not content: `legacy/data/i18n.js:193-215`
 * maps `type.Residential` -> `مسکونی` for the whole interface. Storing a translated
 * status per record — as `legacy/data/works.fa.js` redundantly does for design works —
 * would give 76 places for one word to drift.
 *
 * STILL TRUE AFTER PROMPT 9, with one addition. A content row's taxonomy column is still a
 * single canonical English string and is still never per-locale. What prompt 9 added is
 * `taxonomy_terms` at the foot of this file: ONE row per option, carrying the per-locale
 * LABEL for that option. So the translation moved from the message catalog to a table an
 * editor can change — it did not move onto the 76 content rows, and the count of places one
 * word can drift is still one.
 *
 * ─── JSON COLUMNS ─────────────────────────────────────────────────────────────────
 * Stored as TEXT holding a JSON string, never `mode: 'json'`. drizzle's json mode
 * `JSON.parse`s and hands back `unknown`-shaped data that the caller must cast; a cast is
 * an unverifiable claim. These columns are parsed by the zod schemas in
 * `@/common/schemas/` instead, which is a claim the runtime enforces.
 *
 * ─── IMAGE COLUMNS (prompt 10) ────────────────────────────────────────────────────
 * A record that takes a picture carries a nullable TEXT `cover_image` holding the path
 * `/api/media` serves it from, plus a per-locale `cover_alt_en` / `cover_alt_fa` pair. The
 * path column is nullable and NULL is the correct value for every row that exists today:
 * 76 projects genuinely have no photograph, and a record with no image keeps the drawing
 * `common/lib/art/` generates from its slug.
 *
 * ALT TEXT IS A COLUMN PAIR because it is CONTENT — it is a sentence a reader hears in
 * their own language, so it translates like every other translated field and not like a
 * taxonomy value. It is nullable in the DATABASE and required by the WRITE schemas whenever
 * an image is present; the constraint is cross-field ("required if"), which SQLite cannot
 * express as a column type and which belongs with the other write rules regardless.
 *
 * A GALLERY is a per-locale pair of JSON columns, per the rule immediately below. See
 * `projects.gallery_en`.
 *
 * ─── AND SINCE PROMPT 14, EVERY CONTENT TABLE HAS BOTH ────────────────────────────
 * `media`, `studio` and `contact` gained `gallery_en` / `gallery_fa`, and `contact` gained
 * the `cover_image` / `cover_alt_*` trio it never had. Six of the seven content tables now
 * carry the same image shape; the exception is `index_cards`, which takes a cover and no
 * gallery because a column of the front page shows exactly one picture.
 *
 * The paragraph above about a record with no image keeping its drawing is NO LONGER TRUE
 * FOR RECORDS. Prompt 14 reversed it: an empty image column renders an empty slot, and the
 * generated art survives only on the five index columns and the studio's portraits. See
 * AGENTS.md, "Galleries and required fields (prompt 14)".
 *
 * ─── TIMESTAMPS ───────────────────────────────────────────────────────────────────
 * Stored as INTEGER unix-epoch seconds (`mode: 'timestamp'`), which sorts correctly as a
 * number and needs no string-format agreement between writer and reader.
 */
import { sql } from 'drizzle-orm';
import { check, integer, sqliteTable, text, uniqueIndex } from 'drizzle-orm/sqlite-core';

/** Applied to every row at insert; `updated_at` is re-stamped by the update repository. */
const NOW = sql`(unixepoch())`;

const timestamps = {
  createdAt: integer('created_at', { mode: 'timestamp' }).notNull().default(NOW),
  updatedAt: integer('updated_at', { mode: 'timestamp' }).notNull().default(NOW),
};

/* ═══════════════════════════════════════════════════════════════════════════════
   projects — the 76-record archive, 2013–2025 (legacy/data/projects.js)
   ═══════════════════════════════════════════════════════════════════════════════ */

export const projects = sqliteTable(
  'projects',
  {
    /**
     * The legacy numeric id is kept as the primary key so a slug rename never orphans a
     * record. `autoIncrement` is on for rows the dashboard creates later; SQLite accepts
     * an explicit id on insert and advances its sequence past it, so the seed and the
     * dashboard can share one column.
     */
    id: integer('id').primaryKey({ autoIncrement: true }),
    slug: text('slug').notNull(),

    /**
     * RETIRED IN PROMPT 24, dropped in a later prompt. `types` / `status` / `scale` / `year`
     * moved into `filters` and `area` / `location_*` / `client_*` into `credits`; migration
     * 0008 copied every row across. Nothing reads or writes these columns any more. They keep
     * their data so that a rollback is a code revert, not a data restore, and they have a
     * DEFAULT so an insert that no longer names them still succeeds.
     */
    types: text('types').notNull().default('[]'),
    status: text('status').notNull().default(''),
    scale: text('scale').notNull().default(''),
    year: integer('year').notNull().default(0),
    /** RETIRED IN PROMPT 24, dropped in a later prompt — see this table's first retired column. */
    area: text('area').notNull().default(''),
    /** Seeded from the legacy array order (reverse-chronological); the dashboard edits it. */
    sortOrder: integer('sort_order').notNull().default(0),

    titleEn: text('title_en').notNull(),
    titleFa: text('title_fa').notNull(),
    blurbEn: text('blurb_en').notNull(),
    blurbFa: text('blurb_fa').notNull(),
    descriptionEn: text('description_en').notNull(),
    descriptionFa: text('description_fa').notNull(),
    /** RETIRED IN PROMPT 24, dropped in a later prompt — see this table's first retired column. */
    locationEn: text('location_en').notNull().default(''),
    /** RETIRED IN PROMPT 24, dropped in a later prompt — see this table's first retired column. */
    locationFa: text('location_fa').notNull().default(''),
    /** RETIRED IN PROMPT 24, dropped in a later prompt — see this table's first retired column. */
    clientEn: text('client_en').notNull().default(''),
    /** RETIRED IN PROMPT 24, dropped in a later prompt — see this table's first retired column. */
    clientFa: text('client_fa').notNull().default(''),

    /**
     * The cover photograph's stored path, or NULL for a project with no photograph — which
     * is every row in the archive today. NULL is not a gap to fill: the card and the detail
     * page fall back to the drawing generated from the slug, which is what those pages have
     * always shown.
     */
    coverImage: text('cover_image'),
    /** Required whenever `cover_image` is set — enforced by the write schemas, not here. */
    coverAltEn: text('cover_alt_en'),
    coverAltFa: text('cover_alt_fa'),
    /**
     * The ordered gallery: a JSON string array of `{ path, alt }`, per locale.
     *
     * TEXT holding JSON, never `mode: 'json'` — the rule at the top of this file. The
     * ORDER is the array's order and is what the dashboard's arrow controls change.
     *
     * The two columns are INDEX-ALIGNED, the same convention `studio.founders` already
     * uses: item `i` is the same photograph in both, and only its `alt` differs. That
     * alignment is not left to an editor's care — the dashboard edits ONE list holding both
     * alt texts and splits it into these two columns on save, so the paths and the order
     * have exactly one author and cannot desync.
     */
    galleryEn: text('gallery_en'),
    galleryFa: text('gallery_fa'),

    /**
     * THE FACT ROWS (prompt 21): a JSON array of `{ labelId, valueEn, valueFa }`, rendered
     * under the fixed rows of the detail page's facts table — "Lead Architect: Mansoureh
     * Moslehi". `labelId` names a row of `fact_labels`, which carries the label in both
     * languages; the VALUE is per-locale inside each item.
     *
     * ONE list for both locales, aligned by row — unlike `facts_en` / `facts_fa` on design
     * works and media, which are two free-text lists translated separately. A row is one
     * fact, so it is stored once and cannot exist in one language only.
     *
     * NULLABLE WITH NO DEFAULT, and every row that predates it holds NULL. `creditsColumn`
     * in `@/common/schemas/credit` reads NULL, unparseable JSON and a malformed item as
     * "no row", which is the ban at the foot of AGENTS.md; `common/schemas/__tests__/
     * credit.test.ts` pins it for this table by name.
     *
     * NO FOREIGN KEY to `fact_labels`, for the reason `taxonomy_terms` has none: a row whose
     * label was removed from a database shell must degrade (drop out of the table) rather
     * than fail a read. The dashboard refuses to delete a label a record uses.
     */
    credits: text('credits'),
    /**
     * THE FILTER VALUES (prompt 24): ONE JSON object, `{ [axisKey]: string[] }` —
     * `{"type":["Residential"],"status":["Completed"],"scale":["Large"],"year":["2023"]}`.
     * The keys are `filter_axes.key` for this table's subject; a `single` or `year` axis holds
     * at most one entry, and a year is stored as its string (what a URL carries).
     *
     * It replaced the fixed taxonomy columns above, which are RETIRED: an axis is a row the
     * owner adds in the dashboard now, and a column per axis would be a migration per axis.
     *
     * NULLABLE WITH NO DEFAULT. Migration 0008 backfilled every row that existed; the read
     * (`filtersColumn` in `@/common/schemas/filters`) still treats NULL, junk JSON, a missing
     * key and a non-array value as "no value" PER KEY — the ban at the foot of AGENTS.md,
     * pinned per table by `common/schemas/__tests__/filters.test.ts`.
     */
    filters: text('filters'),

    ...timestamps,
  },
  table => [uniqueIndex('projects_slug_unique').on(table.slug)],
);

/* ═══════════════════════════════════════════════════════════════════════════════
   design_works — 9 records (legacy/data/works.js:10)
   ═══════════════════════════════════════════════════════════════════════════════ */

export const designWorks = sqliteTable(
  'design_works',
  {
    id: integer('id').primaryKey({ autoIncrement: true }),
    slug: text('slug').notNull(),
    /**
     * RETIRED IN PROMPT 24, dropped in a later prompt — as on `projects`: `category` /
     * `status` / `year` moved into `filters`; `client_*`, `scope_*`, `materials_*` and
     * `team_*` into `credits`; the free-text `facts_*` ("Other facts") left the form and the
     * page. Unread, unwritten, kept with their data, and defaulted so an insert succeeds.
     */
    category: text('category').notNull().default(''),
    /** RETIRED IN PROMPT 24, dropped in a later prompt — see this table's first retired column. */
    year: integer('year').notNull().default(0),
    /** RETIRED IN PROMPT 24, dropped in a later prompt — see this table's first retired column. */
    status: text('status').notNull().default(''),
    sortOrder: integer('sort_order').notNull().default(0),

    titleEn: text('title_en').notNull(),
    titleFa: text('title_fa').notNull(),
    blurbEn: text('blurb_en').notNull(),
    blurbFa: text('blurb_fa').notNull(),
    /** RETIRED IN PROMPT 24, dropped in a later prompt — see this table's first retired column. */
    clientEn: text('client_en').notNull().default(''),
    /** RETIRED IN PROMPT 24, dropped in a later prompt — see this table's first retired column. */
    clientFa: text('client_fa').notNull().default(''),
    /** RETIRED IN PROMPT 24, dropped in a later prompt — see this table's first retired column. */
    scopeEn: text('scope_en').notNull().default(''),
    /** RETIRED IN PROMPT 24, dropped in a later prompt — see this table's first retired column. */
    scopeFa: text('scope_fa').notNull().default(''),
    /** RETIRED IN PROMPT 24, dropped in a later prompt — see this table's first retired column. */
    materialsEn: text('materials_en').notNull().default(''),
    /** RETIRED IN PROMPT 24, dropped in a later prompt — see this table's first retired column. */
    materialsFa: text('materials_fa').notNull().default(''),
    descriptionEn: text('description_en').notNull(),
    descriptionFa: text('description_fa').notNull(),
    /** JSON string array of names. RETIRED IN PROMPT 24, dropped in a later prompt. */
    teamEn: text('team_en').notNull().default('[]'),
    /** RETIRED IN PROMPT 24, dropped in a later prompt — see this table's first retired column. */
    teamFa: text('team_fa').notNull().default('[]'),
    /** JSON array of `{ k, v }`. RETIRED IN PROMPT 24, dropped in a later prompt. */
    factsEn: text('facts_en').notNull().default('[]'),
    /** RETIRED IN PROMPT 24, dropped in a later prompt — see this table's first retired column. */
    factsFa: text('facts_fa').notNull().default('[]'),

    /** Same four columns as `projects`, same reasons — see there. */
    coverImage: text('cover_image'),
    coverAltEn: text('cover_alt_en'),
    coverAltFa: text('cover_alt_fa'),
    galleryEn: text('gallery_en'),
    galleryFa: text('gallery_fa'),
    /** The fact rows (prompt 21) — see `projects.credits`. NULL on every older row. */
    credits: text('credits'),
    /** The filter values (prompt 24) — see `projects.filters`. */
    filters: text('filters'),
    /**
     * The work's one PDF (prompt 27): a stored path, `YYYY/MM/<hex>.pdf`, the same file in
     * both languages. NULLABLE with no default — NULL on every row that predates migration
     * 0010, and NULL is "no PDF", which is what those rows mean. Read by `pdfPath`, which
     * also reads a malformed value as NULL (`common/schemas/pdf.ts`).
     */
    pdfFile: text('pdf_file'),
    /**
     * THE PAGE'S LAYOUT (prompt 28): `'vertical'` (one column, sections in `section_order`)
     * or `'split'` (two columns, the PDF at the inline end). NOT NULL with a default, so every
     * row that predates migration 0011 reads as the vertical page it already was. The read
     * schema also reads any other value as vertical (`@/common/schemas/detail-layout`).
     */
    layout: text('layout', { enum: ['vertical', 'split'] })
      .notNull()
      .default('vertical'),
    /**
     * WHETHER THE PAGE SHOWS THE COVER (prompt 31). `false` leaves the cover out of the head
     * plates and the viewer, so a PDF can be the first thing a visitor sees; the card on
     * `/design` keeps it either way. NOT NULL DEFAULT 1, so every row that predates migration
     * 0012 reads as shown — and the read schema reads a missing or NULL value as `true` too.
     */
    showCover: integer('show_cover', { mode: 'boolean' }).notNull().default(true),
    /**
     * A JSON array of section keys (`DESIGN_SECTION_KEYS`), or NULL for the default order.
     * NULLABLE with no default: NULL on every older row, which is exactly "the order the page
     * had". Normalised on read — a missing key is appended, an unknown one dropped.
     */
    sectionOrder: text('section_order'),

    ...timestamps,
  },
  table => [uniqueIndex('design_works_slug_unique').on(table.slug)],
);

/* ═══════════════════════════════════════════════════════════════════════════════
   media — 14 records (legacy/data/works.js:273)
   ═══════════════════════════════════════════════════════════════════════════════ */

export const media = sqliteTable(
  'media',
  {
    id: integer('id').primaryKey({ autoIncrement: true }),
    slug: text('slug').notNull(),
    /**
     * Publication | Award | Lecture | Exhibition. RETIRED IN PROMPT 24, dropped in a later
     * prompt — as on `projects`: `type` / `year` moved into `filters`; `outlet_*` and
     * `author_*` into `credits`; the free-text `facts_*` left the form and the page. Unread,
     * unwritten, kept with their data, and defaulted so an insert succeeds.
     */
    type: text('type').notNull().default(''),
    /** RETIRED IN PROMPT 24, dropped in a later prompt — see this table's first retired column. */
    year: integer('year').notNull().default(0),
    /**
     * The related project's slug, or NULL for the four entries about the practice rather
     * than a building. Deliberately NOT a foreign key: a project may be un-published or
     * re-slugged from the dashboard, and a press cutting about it does not stop existing
     * when that happens. The join is resolved in the service, tolerating a miss.
     */
    projectSlug: text('project_slug'),
    sortOrder: integer('sort_order').notNull().default(0),

    titleEn: text('title_en').notNull(),
    titleFa: text('title_fa').notNull(),
    /**
     * Translated in some records and left in Latin script in others — `works.fa.js:283`
     * keeps "ArchDaily" as-is. Both columns exist even though many pairs are identical,
     * because which ones differ is content, not a rule.
     */
    outletEn: text('outlet_en').notNull().default(''),
    /** RETIRED IN PROMPT 24, dropped in a later prompt — see this table's first retired column. */
    outletFa: text('outlet_fa').notNull().default(''),
    blurbEn: text('blurb_en').notNull(),
    blurbFa: text('blurb_fa').notNull(),
    /**
     * NULLABLE, and the only nullable text pair in the content model. Five of the fourteen
     * entries are awards and carry `author: null` in `legacy/data/works.js` — an award has
     * no byline, which is a fact about the record and not a missing value. Storing `''`
     * would erase the difference between "nobody wrote it" and "we forgot to enter who".
     *
     * RETIRED IN PROMPT 24, dropped in a later prompt (an Author fact row now).
     */
    authorEn: text('author_en'),
    /** RETIRED IN PROMPT 24, dropped in a later prompt — see this table's first retired column. */
    authorFa: text('author_fa'),
    excerptEn: text('excerpt_en').notNull(),
    excerptFa: text('excerpt_fa').notNull(),
    contextEn: text('context_en').notNull(),
    contextFa: text('context_fa').notNull(),
    /** JSON array of `{ k, v }`. RETIRED IN PROMPT 24, dropped in a later prompt. */
    factsEn: text('facts_en').notNull().default('[]'),
    /** RETIRED IN PROMPT 24, dropped in a later prompt — see this table's first retired column. */
    factsFa: text('facts_fa').notNull().default('[]'),

    /**
     * A COVER AND A GALLERY — the same five columns `projects` and `design_works` carry.
     *
     * ─── THIS REVERSES "A MEDIA ENTRY CARRIES ONE IMAGE AT MOST" (prompt 14) ──────────
     * Prompt 10 gave this table a cover and no gallery, on the argument that a press
     * cutting or an award notice is one picture. That was too narrow: an exhibition or a
     * lecture is photographed like anything else, and the plumbing is identical to the two
     * tables that already have it. What is UNCHANGED is the fallback seed — with no cover
     * of its own the card still takes the drawing from the RELATED PROJECT rather than from
     * the entry, so a cutting about a building still carries the building.
     *
     * Both gallery columns are NULLABLE and every existing row holds NULL. `galleryColumn`
     * in `@/common/schemas/image` degrades NULL and unparseable JSON alike to `[]`, which
     * is what keeps the ban at the foot of AGENTS.md satisfied for a column added to rows
     * that predate it; `common/schemas/__tests__/image.test.ts` pins that for this table.
     */
    coverImage: text('cover_image'),
    coverAltEn: text('cover_alt_en'),
    coverAltFa: text('cover_alt_fa'),
    galleryEn: text('gallery_en'),
    galleryFa: text('gallery_fa'),
    /** The fact rows (prompt 21) — see `projects.credits`. NULL on every older row. */
    credits: text('credits'),
    /** The filter values (prompt 24) — see `projects.filters`. */
    filters: text('filters'),
    /**
     * THE VIDEOS (prompt 26): a JSON array of `{ path, poster, captionEn, captionFa }`, in
     * the order the entry's page plays them. `path` is a stored VIDEO path, `poster` a stored
     * IMAGE path or null, and the captions optional strings, one per language — so, unlike
     * the gallery, ONE column rather than an `_en` / `_fa` pair: the file and the poster are
     * the same in both languages, and only the captions differ.
     *
     * NULLABLE with no default, like `gallery_en`, and every row that predates it holds NULL.
     * `videosColumn` in `@/common/schemas/video` reads NULL and unparseable JSON as `[]` —
     * the ban at the foot of AGENTS.md — and `__tests__/video.test.ts` pins it for this
     * column by name. The files live under `UPLOAD_DIR` beside the photographs.
     */
    videos: text('videos'),
    /** The page's layout (prompt 28) — see `design_works.layout`. */
    layout: text('layout', { enum: ['vertical', 'split'] })
      .notNull()
      .default('vertical'),
    /** Whether the page shows the cover (prompt 31) — see `design_works.show_cover`. */
    showCover: integer('show_cover', { mode: 'boolean' }).notNull().default(true),
    /**
     * A JSON array of section keys (`MEDIA_SECTION_KEYS`), or NULL for the default order —
     * see `design_works.section_order`.
     */
    sectionOrder: text('section_order'),

    ...timestamps,
  },
  table => [uniqueIndex('media_slug_unique').on(table.slug)],
);

/* ═══════════════════════════════════════════════════════════════════════════════
   studio — ONE row, the editorial block (legacy/data/studio.js:25)
   ═══════════════════════════════════════════════════════════════════════════════ */

/**
 * Singleton. The id is pinned to 1 by a CHECK constraint rather than by convention, so a
 * second row is a database error and not a page that silently renders whichever row came
 * back first.
 */
export const studio = sqliteTable(
  'studio',
  {
    id: integer('id').primaryKey(),

    manifestoEn: text('manifesto_en').notNull(),
    manifestoFa: text('manifesto_fa').notNull(),
    /**
     * JSON `{ name, role, born, bio, image, imageAlt }[]`.
     *
     * A PORTRAIT LIVES INSIDE THE EXISTING STRUCTURE rather than in new columns, because a
     * founder is already a row of this array and a parallel `founder_portraits` column
     * would have to stay index-aligned with it by hand. `image` is the stored path (`''`
     * for a founder with no photograph, who keeps the generated portrait); `imageAlt` is
     * the per-locale sentence, which is per-locale for free because these two columns
     * already are.
     *
     * The IMAGE has one author: the dashboard offers the uploader on the English side only
     * and the save copies each `image` across to the Persian array by index. So the two
     * arrays can differ in their `imageAlt` — which is the point — and never in which
     * photograph a founder has.
     */
    foundersEn: text('founders_en').notNull(),
    foundersFa: text('founders_fa').notNull(),
    /** JSON `{ label, value }[]`. */
    statsEn: text('stats_en').notNull(),
    statsFa: text('stats_fa').notNull(),
    /** JSON `string[]` — 22 names. */
    teamEn: text('team_en').notNull(),
    teamFa: text('team_fa').notNull(),
    /** JSON `string[]` — 40 names. */
    alumniEn: text('alumni_en').notNull(),
    alumniFa: text('alumni_fa').notNull(),
    /** JSON `{ year, title, project, body }[]`. */
    awardsEn: text('awards_en').notNull(),
    awardsFa: text('awards_fa').notNull(),
    /** JSON `{ year, text }[]`. */
    chaptersEn: text('chapters_en').notNull(),
    chaptersFa: text('chapters_fa').notNull(),

    /**
     * THE PAGE'S OWN GALLERY (prompt 14) — one list for the whole record, not one per
     * section, and not per founder.
     *
     * A founder's portrait stays inside `founders_*` where prompt 10 put it, because a
     * portrait belongs to a person and this belongs to the page. The first image fills the
     * hero band at the top of `/studio`, which until prompt 14 was a drawing at a fixed
     * seed; the rest render in the gallery band below it.
     *
     * NULLABLE, and the one existing row holds NULL — see `media.gallery_en` for why that
     * is safe and where it is pinned.
     */
    galleryEn: text('gallery_en'),
    galleryFa: text('gallery_fa'),

    ...timestamps,
  },
  table => [check('studio_singleton', sql`${table.id} = 1`)],
);

/* ═══════════════════════════════════════════════════════════════════════════════
   contact — ONE row, the editable content of the public contact page
   (legacy/data/studio.js:165 + legacy/data/studio.fa.js:109)
   ═══════════════════════════════════════════════════════════════════════════════ */

/**
 * Which fields are per-locale is NOT a guess: it mirrors `CONTACT_FA` exactly. That object
 * translates `address`, `district`, `city`, `country`, `hours`, `socials` and `careers`
 * and nothing else, so everything else is a single shared column.
 *
 * `socials` is per-locale despite being structured data, because the Persian layer
 * translates the platform NAMES (`اینستاگرام`) while keeping the handles identical.
 *
 * Singleton, pinned the same way `studio` is.
 */
export const contact = sqliteTable(
  'contact',
  {
    id: integer('id').primaryKey(),

    /* Shared — identical in both locales, and wrong to duplicate. A postcode or an email
       address translated per locale is a second value that can drift from the real one. */
    postcode: text('postcode').notNull(),
    phone: text('phone').notNull(),
    /** The `tel:` target: digits only, no spaces or punctuation. */
    phoneHref: text('phone_href').notNull(),
    email: text('email').notNull(),
    press: text('press').notNull(),
    /**
     * Stored as TEXT, not REAL. A latitude is an exact decimal the studio typed, and a
     * float round-trip turns `35.8112` into `35.811199999999999` in a map URL.
     */
    lat: text('lat').notNull(),
    lng: text('lng').notNull(),

    /* Per-locale — present in CONTACT_FA. */
    addressEn: text('address_en').notNull(),
    addressFa: text('address_fa').notNull(),
    districtEn: text('district_en').notNull(),
    districtFa: text('district_fa').notNull(),
    cityEn: text('city_en').notNull(),
    cityFa: text('city_fa').notNull(),
    countryEn: text('country_en').notNull(),
    countryFa: text('country_fa').notNull(),
    hoursEn: text('hours_en').notNull(),
    hoursFa: text('hours_fa').notNull(),
    careersEn: text('careers_en').notNull(),
    careersFa: text('careers_fa').notNull(),
    /**
     * JSON `{ name, handle, url? }[]`. `url` is new in prompt 23 and ABSENT from every item
     * stored before it; `socialSchema` reads the absence as `''` (the ban at the foot of
     * AGENTS.md), and the page renders a social with no URL as text, as it always did.
     */
    socialsEn: text('socials_en').notNull(),
    socialsFa: text('socials_fa').notNull(),

    /**
     * THE OWNER'S ADDRESSES AND PHONES AS LISTS (prompt 23), replacing on the page the single
     * `address_*` pair and the single `phone` / `phone_href`, which stay in the table unread.
     *
     *  - `addresses_en` / `addresses_fa`: JSON `{ label, text }[]` — "آتلیه معماری: تهران،
     *    تجریش". Per-locale, like every translated field; the dashboard refuses an English
     *    list beside an empty Persian one (`requireTranslatedList`).
     *  - `phones`: JSON `{ display, href }[]`, ONE list for both locales — a number is not
     *    translated. `display` is stored in Latin digits and shaped by `num()` on `/fa`;
     *    `href` is the `tel:` target, digits and an optional leading `+`.
     *
     * NULLABLE with no default, so the one existing row holds NULL after the migration; the
     * read schemas turn NULL, junk JSON and a malformed item into "no item"
     * (`common/schemas/contact.ts`), pinned per column in `__tests__/contact.test.ts`.
     */
    addressesEn: text('addresses_en'),
    addressesFa: text('addresses_fa'),
    phones: text('phones'),

    /**
     * PICTURES, WHICH THIS TABLE HAD NONE OF (prompt 14).
     *
     * The contact page had two drawings seeded from CONSTANTS — a street elevation across
     * the top and a courtyard plan beside the address — so neither was ever a fact about
     * the record. Both slots take a photograph now: the cover fills the hero band, the
     * first gallery image fills the plan slot, and the rest render in a band below.
     *
     * The trio matches `projects.cover_image` exactly, columns and rules alike, so the
     * uploader, the stored-path pattern, the alt rule and `/api/media` all apply with
     * nothing added. Every column is NULLABLE and the one existing row holds NULL.
     */
    coverImage: text('cover_image'),
    coverAltEn: text('cover_alt_en'),
    coverAltFa: text('cover_alt_fa'),
    galleryEn: text('gallery_en'),
    galleryFa: text('gallery_fa'),

    ...timestamps,
  },
  table => [check('contact_singleton', sql`${table.id} = 1`)],
);

/* ═══════════════════════════════════════════════════════════════════════════════
   about — ONE row, the editable CONTENT of /about (prompt 35)
   ═══════════════════════════════════════════════════════════════════════════════ */

/**
 * Everything `/about` shows that is content: the lead paragraph, the disciplines, the
 * place it is based in, the profile heading, the name, the role, the biography, the
 * portrait with its description, and the co-founders. Its OWN table, not the hidden
 * `studio` record: the two pages are different documents and Studio may come back.
 *
 * ─── NO ROW IS SEEDED, AND EMPTY IS A FALLBACK, NOT A BLANK ───────────────────────
 * Until the first save there is no row at all, and `/about` renders the message catalog's
 * `about.*` text and the shipped portrait exactly as it did before this table existed. A
 * row that exists falls back FIELD BY FIELD: an empty column shows the catalog's wording
 * for that field (`AboutScreen`). So every text column is NOT NULL DEFAULT '' — `''` is the
 * one spelling of "not written", and there is nothing for a seed to keep in sync.
 *
 * `bio_*` holds several paragraphs separated by a blank line. `portrait_image` is an
 * upload path or NULL (the shipped portrait). `cofounders_*` are JSON
 * `{ name, role, bio, image, imageAlt }[]` — `studio.founders`' shape without `born` — and,
 * as there, the IMAGE has one author: the dashboard uploads on the English list only and
 * the save copies each path into the Persian list by index. Nullable, read as `[]`.
 *
 * Singleton, pinned to id 1 the way `contact` is.
 */
export const about = sqliteTable(
  'about',
  {
    id: integer('id').primaryKey(),

    leadEn: text('lead_en').notNull().default(''),
    leadFa: text('lead_fa').notNull().default(''),
    disciplinesEn: text('disciplines_en').notNull().default(''),
    disciplinesFa: text('disciplines_fa').notNull().default(''),
    basedEn: text('based_en').notNull().default(''),
    basedFa: text('based_fa').notNull().default(''),
    profileHeadingEn: text('profile_heading_en').notNull().default(''),
    profileHeadingFa: text('profile_heading_fa').notNull().default(''),
    nameEn: text('name_en').notNull().default(''),
    nameFa: text('name_fa').notNull().default(''),
    roleEn: text('role_en').notNull().default(''),
    roleFa: text('role_fa').notNull().default(''),
    bioEn: text('bio_en').notNull().default(''),
    bioFa: text('bio_fa').notNull().default(''),

    portraitImage: text('portrait_image'),
    portraitAltEn: text('portrait_alt_en'),
    portraitAltFa: text('portrait_alt_fa'),

    cofoundersEn: text('cofounders_en'),
    cofoundersFa: text('cofounders_fa'),

    ...timestamps,
  },
  table => [check('about_singleton', sql`${table.id} = 1`)],
);

/* ═══════════════════════════════════════════════════════════════════════════════
   home_backdrop — ONE row, the front page's photograph per theme (prompt 46)
   ═══════════════════════════════════════════════════════════════════════════════ */

/**
 * The photograph behind the five-column index: one for the dark theme (night) and one for
 * the light theme (day), uploaded from the "Front page background" section of
 * `/dashboard/index-cards`. Its OWN table, `about`'s precedent: `index_cards` is keyed by
 * section and has no row that means "the whole page".
 *
 * ─── NO ROW IS SEEDED, AND NULL IS THE SHIPPED FILE ───────────────────────────────
 * Until the first save there is no row, and `HomeBackdrop` renders the shipped
 * `public/home/landing-night.webp` / `landing.webp` exactly as before this table existed.
 * Each column falls back on its own: a NULL `night_image` shows the shipped night picture
 * whatever `day_image` holds. Both are upload paths, the column type of
 * `about.portrait_image`. No alt columns: the picture is decorative (`alt=""`).
 *
 * Singleton, pinned to id 1 the way `about` is.
 */
export const homeBackdrop = sqliteTable(
  'home_backdrop',
  {
    id: integer('id').primaryKey(),
    nightImage: text('night_image'),
    dayImage: text('day_image'),
    ...timestamps,
  },
  table => [check('home_backdrop_singleton', sql`${table.id} = 1`)],
);

/* ═══════════════════════════════════════════════════════════════════════════════
   contact_messages — the INBOUND side: submissions from the public form
   ═══════════════════════════════════════════════════════════════════════════════ */

/**
 * The other half of "contacts": `contact` above is editable page CONTENT, this is the
 * inbox. Written by the public form in prompt 5, read by the dashboard in prompt 7.
 *
 * No per-locale columns, deliberately: a visitor writes in whichever language they choose
 * and there is nothing to translate. `read_at` is nullable because "unread" is the absence
 * of a read time, not a boolean that can disagree with one.
 */
export const contactMessages = sqliteTable('contact_messages', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  name: text('name').notNull(),
  email: text('email').notNull(),
  subject: text('subject').notNull(),
  body: text('body').notNull(),
  createdAt: integer('created_at', { mode: 'timestamp' }).notNull().default(NOW),
  readAt: integer('read_at', { mode: 'timestamp' }),
});

/* ═══════════════════════════════════════════════════════════════════════════════
   index_cards — the WORDS AND THE PICTURE on each of the five columns (prompt 13)
   ═══════════════════════════════════════════════════════════════════════════════ */

/**
 * FIVE ROWS, FOREVER, KEYED ON THE NAV IDS. This is a bounded reversal of the decision in
 * `common/constants/site.ts`, and the boundary is the whole design.
 *
 * That file says the wordmark and the five section ids are CHROME: they are referenced by
 * the route tree, by `.col[data-id]` in the ported CSS and by the shell transition, so
 * making them editable would let a dashboard save delete a route. That reasoning is
 * correct and stands. `id`, `path`, `art` and `seed` are still constants and nobody can
 * edit them.
 *
 * What is NOT chrome is the words on the card and the picture behind it, and that is what
 * this table holds. `section_id` is the PRIMARY KEY and it is one of the five NAV ids: the
 * table can never gain a sixth row that means anything, and deleting a row deletes CONTENT,
 * never a route — the column keeps rendering, from the message catalog.
 *
 * ─── EVERY COLUMN DEGRADES, AND THE ROW ITSELF IS OPTIONAL ────────────────────────
 * `title_*` and `caption_*` are `NOT NULL DEFAULT ''` rather than nullable, because `''`
 * is what an empty form control holds and one spelling of "nothing" is enough. An empty
 * value — or a missing row entirely — falls back to `nav.<id>` / `cap.<id>` in the message
 * catalog, which is exactly what the columns showed before this table existed. That is why
 * seeding it is a convenience rather than a requirement, and why a column can never render
 * blank. See `index-card-service.ts`.
 *
 * ─── THE IMAGE TRIO IS PROMPT 10'S, UNCHANGED ─────────────────────────────────────
 * The same three columns `projects`, `design_works` and `media` carry, so the uploader,
 * the stored-path pattern, the alt rule and `/api/media` all apply with nothing added.
 * A column with no picture keeps its generated drawing — the decision recorded for records
 * in prompt 10, taken the same way here for the same reason.
 */
export const indexCards = sqliteTable('index_cards', {
  /** One of the five ids in `NAV`. Not an autoincrement id: the identity is the section. */
  sectionId: text('section_id').primaryKey(),

  titleEn: text('title_en').notNull().default(''),
  titleFa: text('title_fa').notNull().default(''),
  captionEn: text('caption_en').notNull().default(''),
  captionFa: text('caption_fa').notNull().default(''),

  /** The trio from prompt 10 — see `projects.cover_image` for all of it. */
  coverImage: text('cover_image'),
  coverAltEn: text('cover_alt_en'),
  coverAltFa: text('cover_alt_fa'),

  ...timestamps,
});

/* ═══════════════════════════════════════════════════════════════════════════════
   taxonomy_terms — every closed axis, for every subject, in ONE table (prompt 9)
   ═══════════════════════════════════════════════════════════════════════════════ */

/**
 * The editable replacement for the frozen arrays in `@/common/schemas/enums.ts`.
 *
 * Until prompt 9 every taxonomy was an `as const` array in code and the write schemas
 * enforced it with `z.enum`, so adding a category, retiring one, reordering the options or
 * changing a Persian label were all code edits and a deploy — from a dashboard that exists
 * so the studio would not need one. A term is a row now, and the arrays survive only as
 * this table's seed source (that file's header says so).
 *
 * ─── ONE TABLE, NOT ONE PER SUBJECT ───────────────────────────────────────────────
 * `subject` + `axis` discriminate: project type/status/scale, design category/status, media
 * type. The axes differ but the SHAPE does not — a value, two labels, a position, a flag —
 * so three tables would be three migrations, three repositories and three editors for one
 * change, and the editor component would still have to branch on which one it was reading.
 *
 * ─── THE UNIQUE INDEX IS LOAD-BEARING ─────────────────────────────────────────────
 * (`subject`, `axis`, `value`) is the identity of a term: it is the triple a content row's
 * stored string resolves against. Without the index two rows can claim one value, and then
 * the option list renders it twice, the usage count is attributed to whichever was read
 * first, and deleting one leaves the other — with no error anywhere. A UNIQUE constraint
 * turns all of that into one loud failure at the moment of the second insert.
 *
 * ─── THERE IS DELIBERATELY NO FOREIGN KEY ─────────────────────────────────────────
 * A content row stores the canonical English STRING, not a term id, for exactly the reason
 * `media.project_slug` above gives: a term may be hidden, or may be deleted from a database
 * shell, or may never have existed for a value some older row carries — and a row holding
 * an unrecognized value must DEGRADE (render its raw value, still be filterable) rather
 * than disappear or fail a foreign-key check. `enums.ts` has argued that since prompt 2 and
 * the read schemas type these columns as a plain string to make it true.
 *
 * ─── `labelEn` / `labelFa` ARE CONTENT, NOT INTERFACE COPY ────────────────────────
 * This is the one place the "taxonomy values are NOT translated here" note above is
 * qualified. The stored VALUE is still one canonical English string per row and is still
 * not per-locale; what is per-locale is the label an editor may now change, which is why it
 * is a column pair like every other translated field rather than a key in the message
 * catalog. The catalog stays as the fallback for a value with no term.
 */
export const taxonomyTerms = sqliteTable(
  'taxonomy_terms',
  {
    id: integer('id').primaryKey({ autoIncrement: true }),
    /** `project` | `design` | `media` — which content table's rows carry this value. */
    subject: text('subject').notNull(),
    /**
     * The `filter_axes.key` of an axis of this subject whose kind is `single` or `multi` —
     * `type`, `status`, `scale`, `category`, or one the owner added (prompt 24). No longer a
     * closed set: the write path checks it against `filter_axes`, not against an enum.
     */
    axis: text('axis').notNull(),
    /**
     * The canonical English string a content row actually stores — `'Interior Design'`,
     * `'Under Construction'`. IMMUTABLE after creation (AGENTS.md): renaming it would have
     * to rewrite every content row holding the old string inside the same transaction, and
     * a partial rename is data corruption behind a green toast. The labels carry any change.
     */
    value: text('value').notNull(),
    labelEn: text('label_en').notNull(),
    labelFa: text('label_fa').notNull(),
    /**
     * The order options appear in, within one (`subject`, `axis`) group. Seeded from the
     * position in the `enums.ts` array, which is deliberate and not alphabetical, and
     * renumbered from the index by `moveTaxonomyTerm` for the same reason `moveProject`
     * does it: a swap is a silent no-op the moment two rows share a value.
     */
    sortOrder: integer('sort_order').notNull().default(0),
    /**
     * Shown on the public filter rails. `false` retires an option WITHOUT touching the rows
     * that use it — they stay reachable and rendered, which is what makes this the
     * non-destructive answer to "can I get rid of this?" and the thing an in-use delete
     * points at.
     */
    visible: integer('visible', { mode: 'boolean' }).notNull().default(true),

    ...timestamps,
  },
  table => [
    uniqueIndex('taxonomy_terms_identity_unique').on(table.subject, table.axis, table.value),
  ],
);

/* ═══════════════════════════════════════════════════════════════════════════════
   fact_labels — the labels of the fact rows on a detail page (prompt 21)
   ═══════════════════════════════════════════════════════════════════════════════ */

/**
 * "Lead Architect", "Photographer", "Structure", "Design Team" — the left-hand side of a
 * fact row, in both languages. An unlimited list the editor manages in the dashboard's
 * "Fact labels" area; a content row's `credits` column names one of these by `id`.
 *
 * Modelled on `taxonomy_terms` (a label pair, a position, a visible flag), with one
 * difference: there is no canonical `value`. A content row stores the label's ID, not a
 * string, so a rename is one write here and reaches every page through the
 * `fact-labels` cache tag — there is no copy of the label on any content row to drift.
 *
 * ─── BOTH LABELS ARE UNIQUE ───────────────────────────────────────────────────────
 * The bulk importer matches a spec sheet's "Lead Architect:" against `label_en` and
 * "معمار ارشد:" against `label_fa`. Two labels with the same English would make that
 * match ambiguous, so the index refuses the second one; the service checks first so the
 * editor gets a message on the field instead of a constraint error.
 *
 * `visible = false` takes a label's rows off every public page without touching a record;
 * it is what an in-use delete points at, as the taxonomy's toggle is.
 */
export const factLabels = sqliteTable(
  'fact_labels',
  {
    id: integer('id').primaryKey({ autoIncrement: true }),
    labelEn: text('label_en').notNull(),
    labelFa: text('label_fa').notNull(),
    /** The order the dashboard lists labels in. Renumbered by `planReorder`, like a term's. */
    sortOrder: integer('sort_order').notNull().default(0),
    visible: integer('visible', { mode: 'boolean' }).notNull().default(true),

    ...timestamps,
  },
  table => [
    uniqueIndex('fact_labels_label_en_unique').on(table.labelEn),
    uniqueIndex('fact_labels_label_fa_unique').on(table.labelFa),
  ],
);

/* ═══════════════════════════════════════════════════════════════════════════════
   team_members — the people under the portrait on /about (prompt 23)
   ═══════════════════════════════════════════════════════════════════════════════ */

/**
 * The owner's team: a name, an optional role and a photograph each, shown in the "Team"
 * accordion under Mansoureh Moslehi Fard's portrait on `/about`, and edited in the
 * dashboard's "Team" area (add, edit, reorder, hide, delete).
 *
 * ─── NEW AND SEPARATE FROM `studio.team`, ON PURPOSE ──────────────────────────────
 * `studio.team_en` / `team_fa` are two `string[]` of NAMES with no photograph, on a
 * singleton record that is empty and whose editor is hidden (AGENTS.md, "Design and Media
 * back"). A person with a photograph, a position and a visible flag is what the other list
 * areas already are — `fact_labels` is the model — so this is a table of rows, not a third
 * array inside a JSON column. `studio.team` is not touched or migrated.
 *
 * ─── THE PHOTOGRAPH IS ONE PATH, THE DESCRIPTION IS A PAIR ─────────────────────────
 * `image` holds the stored upload path, `''` for "no photograph yet" (the page then shows
 * the shipped placeholder, which is not a viewer trigger). The alt text is per-locale,
 * required by the write schemas whenever there is a photograph, exactly as on every other
 * image column; `toLocaleImage` refuses to render a photograph with no description.
 *
 * `role_*` and the alt pair default to `''`, so a member with only a name is a complete
 * row. Nothing here predates this table, so no column needs to tolerate NULL on read — the
 * read schema still does, for a row edited by hand.
 */
export const teamMembers = sqliteTable('team_members', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  nameEn: text('name_en').notNull(),
  nameFa: text('name_fa').notNull(),
  roleEn: text('role_en').notNull().default(''),
  roleFa: text('role_fa').notNull().default(''),
  image: text('image').notNull().default(''),
  imageAltEn: text('image_alt_en').notNull().default(''),
  imageAltFa: text('image_alt_fa').notNull().default(''),
  /** The order the page and the dashboard list members in. Renumbered by `planReorder`. */
  sortOrder: integer('sort_order').notNull().default(0),
  visible: integer('visible', { mode: 'boolean' }).notNull().default(true),

  ...timestamps,
});

/* ═══════════════════════════════════════════════════════════════════════════════
   filter_axes — the filter AXES of each subject, as rows (prompt 24)
   ═══════════════════════════════════════════════════════════════════════════════ */

/**
 * "Type", "Status", "Scale", "Year" on the projects rail; "Category", "Status", "Year" on
 * design; "Type", "Year" on media — and any axis the owner adds ("Region / منطقه"). Until
 * prompt 24 the axes were constants (`SUBJECT_AXES` in `@/common/schemas/taxonomy`) and each
 * was a COLUMN of its content table; now each is a row here, and a record's values live in
 * its `filters` JSON column under the axis's `key`.
 *
 * ─── `key` AND `kind` ARE IMMUTABLE (AGENTS.md, prompt 24, D2) ────────────────────
 * `key` is the URL query parameter (`?type=Residential`) and the key inside every record's
 * `filters` object; `kind` decides how those values are read — `multi` (several terms, the
 * rail matches with `includes`), `single` (one term) or `year` (a four-digit year, not
 * term-backed, options derived from the records). Changing either would reinterpret every
 * stored value behind a green toast, for the reason a term's `value` is immutable. The
 * labels, `required`, `visible` and the order are what an editor changes.
 *
 * `UNIQUE (subject, key)` is the identity, like `taxonomy_terms`' triple. There is no
 * foreign key from a record's `filters` to this table, for that table's reason: a value on
 * an axis that is gone must degrade (be ignored), not fail a read. The dashboard refuses to
 * delete an axis any record carries a value on (409 with the count) and points at `visible`.
 *
 * `required` is enforced by the write actions for VISIBLE axes only — a field the form does
 * not show cannot be demanded of it. A new axis defaults to NOT required, so every existing
 * record stays saveable.
 */
export const filterAxes = sqliteTable(
  'filter_axes',
  {
    id: integer('id').primaryKey({ autoIncrement: true }),
    /** `project` | `design` | `media` — which content table's records carry it. */
    subject: text('subject').notNull(),
    /** `^[a-z][a-z0-9-]*$` — the URL parameter and the `filters` key. IMMUTABLE. */
    key: text('key').notNull(),
    labelEn: text('label_en').notNull(),
    labelFa: text('label_fa').notNull(),
    /** `single` | `multi` | `year`. IMMUTABLE. */
    kind: text('kind').notNull(),
    required: integer('required', { mode: 'boolean' }).notNull().default(false),
    /** The order of the rail's groups, the form's controls and the facts table's rows. */
    sortOrder: integer('sort_order').notNull().default(0),
    /** Shown on the rail, the form and the facts table. `false` hides it without touching a record. */
    visible: integer('visible', { mode: 'boolean' }).notNull().default(true),

    ...timestamps,
  },
  table => [uniqueIndex('filter_axes_identity_unique').on(table.subject, table.key)],
);
