// src/common/schemas/project.ts
/**
 * Contracts for the `projects` table — the 76-record archive ported from
 * `legacy/data/projects.js`.
 *
 * Three schemas, three jobs:
 *
 * - `projectRowSchema` — READ. What `project-repository.ts` parses every row through, and
 *   the ONLY place a project row is validated. Tolerant at the leaves, strict at the
 *   shape: a missing column is a schema bug worth throwing over, a surprising VALUE is
 *   not worth blanking the index page for.
 * - `projectCreateSchema` / `projectUpdateSchema` — WRITE. Exact, and the taxonomy is
 *   enforced here (`z.enum`) rather than on read.
 * - `toLocaleProject` — the single mapper that collapses the bilingual row to one locale.
 *
 * Everything is bilingual by COLUMN PAIR (`titleEn` / `titleFa`), not by row: see
 * `@/common/services/schema`. Persian translates title, blurb and description here.
 *
 * ─── PROMPT 24: FILTERS AND FACT ROWS, NOT FIXED FIELDS ───────────────────────────
 * `types`, `status`, `scale` and `year` became `filters` (`./filters`), keyed by the
 * subject's axes in `filter_axes`; `area`, `location_*` and `client_*` became fact rows in
 * `credits` (migration 0008 moved every row). The retired columns stay in the table (AGENTS.md,
 * D3) but are NOT in these schemas, so nothing can read or write them by accident — a read
 * drops them at the parse, and a write that names one is refused by `strictObject`.
 */
import { z } from 'zod';
import { looseString } from './helpers';
import { pickLocale, type Locale } from './locale';
import {
  galleryColumn,
  galleryItemWriteSchema,
  imagePath,
  imagePathWrite,
  toLocaleGallery,
  toLocaleImage,
} from './image';
import { projectTypeValues } from './enums';
import { creditsColumn, creditWriteSchema, toLocaleCredits, type Credit } from './credit';
import { filtersColumn, filtersWriteSchema } from './filters';
import { FILTER_YEAR_MAX, FILTER_YEAR_MIN, type FilterFact } from './filter-axis';

/* ─────────────────────────────────────────────────────────────────────────────
   READ
   ───────────────────────────────────────────────────────────────────────────── */

export const projectRowSchema = z.object({
  /**
   * NOT tolerant, and never `.catch()`ed. A fabricated id points a dashboard update at
   * the wrong record; an untrustworthy id is a bug, not a degraded read.
   */
  id: z.number(),
  slug: z.string().min(1),
  sortOrder: z.number(),

  titleEn: looseString,
  titleFa: looseString,
  blurbEn: looseString,
  blurbFa: looseString,
  descriptionEn: looseString,
  descriptionFa: looseString,

  /**
   * THE PHOTOGRAPHS (prompt 10), and every one of them is optional.
   *
   * `null` / `[]` is the state of the entire seeded archive and is not a gap: a project
   * with no cover keeps the drawing `kindFor(slug, types)` generates, on the card and on
   * the detail page alike. See `@/common/schemas/image` for why a path with no alt text in
   * the rendered locale counts as "no image" rather than as an undescribed one.
   */
  coverImage: imagePath,
  coverAltEn: looseString,
  coverAltFa: looseString,
  galleryEn: galleryColumn,
  galleryFa: galleryColumn,

  /**
   * THE FACT ROWS (prompt 21). NULL on every project imported or edited before them, which
   * `creditsColumn` reads as `[]` — see `./credit`.
   */
  credits: creditsColumn,

  /**
   * THE FILTER VALUES (prompt 24), per axis key — `{ type: ['Residential'], year: ['2023'] }`.
   * NULL, junk and a bad key read as "no value", per key — see `./filters`.
   */
  filters: filtersColumn,

  createdAt: z.date(),
  updatedAt: z.date(),
});

/** The full bilingual row, as it leaves the repository. */
export type ProjectRow = z.infer<typeof projectRowSchema>;

/* ─────────────────────────────────────────────────────────────────────────────
   LOCALE MAPPER
   ───────────────────────────────────────────────────────────────────────────── */

/**
 * Collapse a bilingual row to one locale.
 *
 * Lives here, not in a component and not in a page, for the reason the whole schemas
 * layer exists: if each surface picked its own columns, the day a field gains a Persian
 * translation would be a hunt through every template instead of one edit here.
 */
export function toLocaleProject(row: ProjectRow, locale: Locale) {
  return {
    id: row.id,
    slug: row.slug,
    sortOrder: row.sortOrder,
    /**
     * The raw values per axis key, NOT per locale: a value is a canonical string (a term's
     * `value`, a year). A card labels the ones it shows through the catalog; the detail read
     * resolves the facts table's rows (`filterFacts`) against the axes and terms.
     */
    filters: row.filters,
    title: pickLocale(locale, row.titleEn, row.titleFa),
    blurb: pickLocale(locale, row.blurbEn, row.blurbFa),
    description: pickLocale(locale, row.descriptionEn, row.descriptionFa),
    /**
     * `{ path, alt } | null` rather than a path and a string, so "is there a picture here"
     * is one check a component cannot half-do — and so the alt text is already in the
     * rendered locale by the time any component sees it.
     */
    cover: toLocaleImage(locale, row.coverImage, row.coverAltEn, row.coverAltFa),
    gallery: toLocaleGallery(locale, row.galleryEn, row.galleryFa),
    /**
     * `{ labelId, value }` — the label is still an id here. The mapper stays pure; the cached
     * detail read attaches the label text (`resolveCredits`), because that needs a table.
     */
    credits: toLocaleCredits(locale, row.credits),
  };
}

/**
 * What a LIST carries: everything the mapper produces except the fact rows, which only a
 * detail page renders. Leaving them off the list reads is what keeps a label rename from
 * purging the index, the sitemap and every card for nothing.
 *
 * Derived from the mapper rather than hand-written beside it, for the same reason wire
 * types are derived with `z.infer`: two declarations of one shape drift, and the compiler
 * validates the stale one.
 */
export type ProjectSummary = Omit<ReturnType<typeof toLocaleProject>, 'credits'>;

/**
 * What a DETAIL page carries: the summary plus its fact rows, labels resolved (prompt 21), and
 * the facts table's axis rows, resolved against `filter_axes` and `taxonomy_terms` (prompt 24).
 */
export type Project = ProjectSummary & { credits: Credit[]; filterFacts: FilterFact[] };

/* ─────────────────────────────────────────────────────────────────────────────
   WRITE — exact. Consumed by the dashboard Server Actions in prompt 6.
   ───────────────────────────────────────────────────────────────────────────── */

/**
 * The bounds shared by this schema and the dashboard's FORM schema
 * (`modules/dashboard/schemas/project-form.ts`), exported so there is exactly one copy of
 * each.
 *
 * The failure this prevents is not hypothetical: prompt 5 shipped `min(10)` in the contact
 * form and `min(1)` in the action that backs it, and a nine-character message was accepted
 * by the server the form had just refused. A bound that appears twice drifts; a bound that
 * appears once cannot.
 *
 * The slug is also the SEED for the project's generated drawings
 * (`legacy/data/projects.js:5`), so its pattern must stay URL- and RNG-safe forever:
 * lowercase ASCII, digits and single hyphens only.
 */
export const PROJECT_SLUG_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
/** A year axis's bounds (prompt 24 moved them to `./filter-axis`, shared by all subjects). */
export const PROJECT_YEAR_MIN = FILTER_YEAR_MIN;
export const PROJECT_YEAR_MAX = FILTER_YEAR_MAX;

/**
 * `strictObject`: an unexpected key on a write is tampering or a mass-assignment attempt,
 * not an additive release to tolerate.
 */
export const projectCreateSchema = z.strictObject({
  slug: z
    .string()
    .min(1)
    .regex(PROJECT_SLUG_PATTERN, 'lowercase words separated by single hyphens'),
  /**
   * THE FILTER VALUES (prompt 24), per axis key. Whether each key names an axis, whether a
   * required axis is present and whether each value is a term is a table lookup — the write
   * ACTION's `checkFilters`, reported as a 422 — so this schema checks only the shape.
   */
  filters: filtersWriteSchema,
  sortOrder: z.number().int().default(0),

  titleEn: z.string().min(1),
  /**
   * STILL REQUIRED, even though the dashboard lets an editor leave Persian blank.
   *
   * Those two facts are not in tension — they are the same decision seen from either end.
   * The seed writes the English value into the `_fa` column wherever an overlay omits a
   * key (`scripts/seed.ts`, reproducing `legacy/js/core/i18n.js:154`), and prompt 6's
   * create/update actions do exactly the same thing with an empty Persian field. So the
   * fallback is applied at the point content is AUTHORED, and by the time a payload
   * reaches this schema both columns are populated. That is precisely what lets
   * `pickLocale` have no fallback branch and `/fa/...` never render a blank page.
   */
  titleFa: z.string().min(1),
  blurbEn: z.string(),
  blurbFa: z.string(),
  descriptionEn: z.string(),
  descriptionFa: z.string(),

  /**
   * NULLABLE, and the alt pair is nullable beside it, because "no photograph" is a normal
   * and permanent state for a record in this archive.
   *
   * The rule that alt text is REQUIRED WHENEVER AN IMAGE IS SET is cross-field, so it lives
   * on the dashboard's form and submission schemas (`modules/dashboard/schemas/image.ts`'s
   * `requireAltWithImage`) rather than here — this schema describes what a column may hold,
   * and by the time a payload reaches it the rule has already been enforced.
   */
  coverImage: imagePathWrite,
  coverAltEn: z.string().nullable(),
  coverAltFa: z.string().nullable(),
  galleryEn: z.array(galleryItemWriteSchema),
  galleryFa: z.array(galleryItemWriteSchema),

  /**
   * The fact rows (prompt 21), one list for both locales. Whether each `labelId` names a
   * real label is a table lookup, so it is checked by the write ACTION after this parse —
   * the same split `unknownTermErrors` makes for the taxonomy.
   */
  credits: z.array(creditWriteSchema),
});

export type ProjectCreate = z.infer<typeof projectCreateSchema>;

/**
 * PATCH semantics: every field optional, so a save sends only what changed. Sending the
 * whole record on every save makes each one a full overwrite that blanks fields another
 * session changed between load and submit.
 */
export const projectUpdateSchema = projectCreateSchema.partial();

export type ProjectUpdate = z.infer<typeof projectUpdateSchema>;

/**
 * Re-exported so a dashboard option list has one import, not two.
 *
 * NOT an option list any more — the options come from `taxonomy_terms`. This array is the
 * seed source and a historical record of the eleven types the archive was built with; see
 * `@/common/schemas/enums`.
 */
export { projectTypeValues };
