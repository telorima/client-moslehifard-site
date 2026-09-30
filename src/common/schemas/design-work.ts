// src/common/schemas/design-work.ts
/**
 * Contracts for the `design_works` table — 9 records ported from `legacy/data/works.js:10`.
 *
 * Persian translates MORE here than it does for a project: title, blurb, client, scope,
 * materials, description, `team` and `facts` — including the facts table, which
 * `legacy/data/works.fa.js:28` translates key AND value. `category`, `year` and `status`
 * are single columns (the taxonomy dictionary translates them; see `./enums`).
 *
 * `legacy/data/works.fa.js` also carries a translated `status`. It is deliberately NOT
 * stored: it duplicates the `status.Completed` entry that the interface dictionary already
 * holds, and nine copies of one word is nine places for it to drift.
 *
 * ─── PROMPT 24: FILTERS AND FACT ROWS ─────────────────────────────────────────────
 * `category`, `status` and `year` became `filters` (`./filters`); `client_*`, `scope_*`,
 * `materials_*` and `team_*` became fact rows in `credits` (migration 0008); the free-text
 * `facts_*` ("Other facts") left the form and the page. The retired columns stay in the table
 * (AGENTS.md, D3) and are not in these schemas — see `./project`'s header.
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
import { creditsColumn, creditWriteSchema, toLocaleCredits, type Credit } from './credit';
import { filtersColumn, filtersWriteSchema } from './filters';
import type { FilterFact } from './filter-axis';
import { pdfPath, pdfPathWrite, toLocalePdf, type LocalePdf } from './pdf';
import {
  DESIGN_SECTION_KEYS,
  layoutColumn,
  layoutWrite,
  sectionOrderColumn,
  sectionOrderWrite,
  showCoverColumn,
  showCoverWrite,
  type DesignSectionKey,
  type DetailLayout,
} from './detail-layout';

/* ── READ ─────────────────────────────────────────────────────────────────────── */

export const designWorkRowSchema = z.object({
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
   * THE PHOTOGRAPHS (prompt 10). Optional throughout: a design work with no product shot
   * keeps the drawing seeded from its slug and steered by its category, exactly as it did
   * before there was any way to upload one. See `@/common/schemas/image`.
   */
  coverImage: imagePath,
  coverAltEn: looseString,
  coverAltFa: looseString,
  galleryEn: galleryColumn,
  galleryFa: galleryColumn,

  /** The fact rows (prompt 21) — see `./credit`. NULL on every older row, read as `[]`. */
  credits: creditsColumn,
  /** The filter values (prompt 24), per axis key — see `./filters`. */
  filters: filtersColumn,
  /**
   * The work's PDF (prompt 27), one stored path for both languages — see `./pdf`. NULL on
   * every row older than migration 0010, and anything that is not a stored PDF path reads
   * as NULL too: the page then has no PDF section rather than no page.
   */
  pdfFile: pdfPath,
  /**
   * The page's layout and its section order (prompt 28) — see `./detail-layout`. Both read
   * tolerantly: a row older than migration 0011 is `'vertical'` with the default order, and
   * the order is always a full permutation of `DESIGN_SECTION_KEYS` once read.
   */
  layout: layoutColumn,
  sectionOrder: sectionOrderColumn(DESIGN_SECTION_KEYS),
  /**
   * Whether the page shows the cover (prompt 31) — see `./detail-layout`. NULL or absent reads
   * as `true`: a row older than migration 0012 keeps its cover on the page.
   */
  showCover: showCoverColumn,

  createdAt: z.date(),
  updatedAt: z.date(),
});

export type DesignWorkRow = z.infer<typeof designWorkRowSchema>;

/* ── LOCALE MAPPER ────────────────────────────────────────────────────────────── */

export function toLocaleDesignWork(row: DesignWorkRow, locale: Locale) {
  return {
    id: row.id,
    slug: row.slug,
    sortOrder: row.sortOrder,
    /** Raw values per axis key, not per locale — see `toLocaleProject`. */
    filters: row.filters,
    title: pickLocale(locale, row.titleEn, row.titleFa),
    blurb: pickLocale(locale, row.blurbEn, row.blurbFa),
    description: pickLocale(locale, row.descriptionEn, row.descriptionFa),
    cover: toLocaleImage(locale, row.coverImage, row.coverAltEn, row.coverAltFa),
    gallery: toLocaleGallery(locale, row.galleryEn, row.galleryFa),
    /** Label ids still — the cached detail read resolves them. See `toLocaleProject`. */
    credits: toLocaleCredits(locale, row.credits),
    /** The PDF viewer's source (prompt 27), or `null`. The same file in both locales. */
    pdf: toLocalePdf(row.pdfFile),
    /** How the detail page lays the work out (prompt 28). The same in both locales. */
    layout: row.layout,
    sectionOrder: row.sectionOrder,
    /** Whether the detail page shows the cover (prompt 31). The card shows it either way. */
    showCover: row.showCover,
  };
}

/**
 * What a list carries — no fact rows, no PDF (prompt 27), no layout (prompt 28) and no cover
 * switch (prompt 31: the card shows its cover either way): a card is a picture and a title, as
 * `MediaSummary` leaves out its videos. See `ProjectSummary`.
 */
export type DesignWorkSummary = Omit<
  ReturnType<typeof toLocaleDesignWork>,
  'credits' | 'pdf' | 'layout' | 'sectionOrder' | 'showCover'
>;

/**
 * What a detail page carries: the summary plus its fact rows and its axis rows, resolved, and
 * its PDF.
 */
export type DesignWork = DesignWorkSummary & {
  credits: Credit[];
  filterFacts: FilterFact[];
  pdf: LocalePdf | null;
  layout: DetailLayout;
  sectionOrder: DesignSectionKey[];
  showCover: boolean;
};

/* ── WRITE ────────────────────────────────────────────────────────────────────── */

export const designWorkCreateSchema = z.strictObject({
  slug: z
    .string()
    .min(1)
    .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, 'lowercase words separated by single hyphens'),
  /** The filter values (prompt 24). Checked against the axes by the action — see `./project`. */
  filters: filtersWriteSchema,
  sortOrder: z.number().int().default(0),

  titleEn: z.string().min(1),
  titleFa: z.string().min(1),
  blurbEn: z.string(),
  blurbFa: z.string(),
  descriptionEn: z.string(),
  descriptionFa: z.string(),

  /** See `projectCreateSchema` — same columns, same nullability, same cross-field rule
   *  living on the dashboard's schemas rather than here. */
  coverImage: imagePathWrite,
  coverAltEn: z.string().nullable(),
  coverAltFa: z.string().nullable(),
  galleryEn: z.array(galleryItemWriteSchema),
  galleryFa: z.array(galleryItemWriteSchema),

  /** The fact rows (prompt 21). Label ids are checked by the action — see `projectCreateSchema`. */
  credits: z.array(creditWriteSchema),

  /** The work's PDF (prompt 27): a path `/api/uploads/pdf` generated, or `null` for none. */
  pdfFile: pdfPathWrite,

  /** The page's layout (prompt 28), and its section order: a permutation, or `null` for the default. */
  layout: layoutWrite,
  sectionOrder: sectionOrderWrite(DESIGN_SECTION_KEYS),
  /** Whether the page shows the cover (prompt 31). Required, like the layout keys. */
  showCover: showCoverWrite,
});

export type DesignWorkCreate = z.infer<typeof designWorkCreateSchema>;

export const designWorkUpdateSchema = designWorkCreateSchema.partial();

export type DesignWorkUpdate = z.infer<typeof designWorkUpdateSchema>;
