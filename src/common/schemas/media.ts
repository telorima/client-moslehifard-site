// src/common/schemas/media.ts
/**
 * Contracts for the `media` table — 14 press, award, lecture and exhibition entries ported
 * from `legacy/data/works.js:273`.
 *
 * Persian translates title, blurb, excerpt and context here.
 *
 * ─── PROMPT 24: FILTERS AND FACT ROWS ─────────────────────────────────────────────
 * `type` and `year` became `filters` (`./filters`); `outlet_*` and `author_*` became fact rows
 * in `credits` (migration 0008); the free-text `facts_*` left the form and the page. The
 * retired columns stay in the table (AGENTS.md, D3) and are not in these schemas. What the
 * paragraph below says about `outlet` is history: it is an Outlet fact row now, with a value
 * per language like any other.
 *
 * `outlet` is the interesting one: it is translated in some records and left in Latin
 * script in others — `legacy/data/works.fa.js:283` keeps "ArchDaily" exactly as written,
 * while other entries render the outlet's name in Persian. Both columns therefore exist
 * even though many pairs hold identical strings; which ones differ is an editorial
 * decision per record, not a rule that could be applied at render time.
 *
 * ─── A GALLERY, AS OF PROMPT 14 ───────────────────────────────────────────────────
 * The line this file used to carry — "a media entry carries one image at most" — is gone.
 * An exhibition or a lecture is photographed like anything else, and the columns are the
 * ones `projects` already has. What survives unchanged is the fallback SEED: an entry with
 * no cover still takes the related PROJECT's slug, so a cutting about a building is still
 * tied to the building rather than to the magazine.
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
import { toLocaleVideos, videoItemWriteSchema, videosColumn, type LocaleVideo } from './video';
import {
  MEDIA_SECTION_KEYS,
  layoutColumn,
  layoutWrite,
  sectionOrderColumn,
  sectionOrderWrite,
  showCoverColumn,
  showCoverWrite,
  type DetailLayout,
  type MediaSectionKey,
} from './detail-layout';

/* ── READ ─────────────────────────────────────────────────────────────────────── */

export const mediaRowSchema = z.object({
  id: z.number(),
  slug: z.string().min(1),
  /**
   * The related project's slug, or `null` for the three entries about the practice rather
   * than a building (the brick essay, the Pars lecture and the biennale). Nullable, NOT optional: the column always exists, and making the key
   * optional would ripple a `?` through every consumer.
   */
  projectSlug: z.string().nullable(),
  sortOrder: z.number(),

  titleEn: looseString,
  titleFa: looseString,
  blurbEn: looseString,
  blurbFa: looseString,
  excerptEn: looseString,
  excerptFa: looseString,
  contextEn: looseString,
  contextFa: looseString,

  /**
   * A COVER AND A GALLERY (prompt 14 widened prompt 10's cover-only), usually absent.
   *
   * `null` / `[]` is the state of every seeded row. `galleryColumn` degrades a NULL column
   * — which is what an `ALTER TABLE ADD COLUMN` leaves on every existing row — and
   * unparseable JSON alike to `[]`, so adding these two columns cannot blank the media
   * page. That is the ban at the foot of AGENTS.md, and
   * `__tests__/image.test.ts` pins it for this table by name.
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
   * The videos (prompt 26) — see `./video`. NULL on every row that predates migration 0009,
   * read as `[]`; `__tests__/video.test.ts` pins that for this column by name.
   */
  videos: videosColumn,
  /**
   * The page's layout and its section order (prompt 28) — see `./detail-layout`. A row older
   * than migration 0011 is `'vertical'` with the default order.
   */
  layout: layoutColumn,
  sectionOrder: sectionOrderColumn(MEDIA_SECTION_KEYS),
  /**
   * Whether the page shows the cover (prompt 31) — see `./detail-layout`. NULL or absent reads
   * as `true`: a row older than migration 0012 keeps its cover on the page.
   */
  showCover: showCoverColumn,

  createdAt: z.date(),
  updatedAt: z.date(),
});

export type MediaRow = z.infer<typeof mediaRowSchema>;

/* ── LOCALE MAPPER ────────────────────────────────────────────────────────────── */

export function toLocaleMedia(row: MediaRow, locale: Locale) {
  return {
    id: row.id,
    slug: row.slug,
    projectSlug: row.projectSlug,
    sortOrder: row.sortOrder,
    /** Raw values per axis key, not per locale — see `toLocaleProject`. */
    filters: row.filters,
    title: pickLocale(locale, row.titleEn, row.titleFa),
    blurb: pickLocale(locale, row.blurbEn, row.blurbFa),
    excerpt: pickLocale(locale, row.excerptEn, row.excerptFa),
    context: pickLocale(locale, row.contextEn, row.contextFa),
    cover: toLocaleImage(locale, row.coverImage, row.coverAltEn, row.coverAltFa),
    gallery: toLocaleGallery(locale, row.galleryEn, row.galleryFa),
    /** Label ids still — the cached detail read resolves them. See `toLocaleProject`. */
    credits: toLocaleCredits(locale, row.credits),
    /** Playable URLs and this locale's caption, in order (prompt 26). */
    videos: toLocaleVideos(locale, row.videos),
    /** How the detail page lays the entry out (prompt 28). The same in both locales. */
    layout: row.layout,
    sectionOrder: row.sectionOrder,
    /** Whether the detail page shows the cover (prompt 31). The card shows it either way. */
    showCover: row.showCover,
  };
}

/**
 * What a list carries — no fact rows, no videos (prompt 26), no layout (prompt 28) and no cover
 * switch (prompt 31: the card shows its cover either way): a card is a picture and a title, and
 * nothing on a list plays anything. See `ProjectSummary`.
 */
export type MediaSummary = Omit<
  ReturnType<typeof toLocaleMedia>,
  'credits' | 'videos' | 'layout' | 'sectionOrder' | 'showCover'
>;

/**
 * What a detail page carries: the summary plus its fact rows and its axis rows, resolved,
 * and its videos.
 */
export type Media = MediaSummary & {
  credits: Credit[];
  filterFacts: FilterFact[];
  videos: LocaleVideo[];
  layout: DetailLayout;
  sectionOrder: MediaSectionKey[];
  showCover: boolean;
};

/* ── WRITE ────────────────────────────────────────────────────────────────────── */

export const mediaCreateSchema = z.strictObject({
  slug: z
    .string()
    .min(1)
    .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, 'lowercase words separated by single hyphens'),
  /** The filter values (prompt 24). Checked against the axes by the action — see `./project`. */
  filters: filtersWriteSchema,
  /**
   * Deliberately not constrained to an existing project slug. A press cutting about a
   * building does not stop existing when that building is un-published or re-slugged from
   * the dashboard; the join is resolved on read and tolerates a miss.
   */
  projectSlug: z.string().nullable(),
  sortOrder: z.number().int().default(0),

  titleEn: z.string().min(1),
  titleFa: z.string().min(1),
  blurbEn: z.string(),
  blurbFa: z.string(),
  excerptEn: z.string(),
  excerptFa: z.string(),
  contextEn: z.string(),
  contextFa: z.string(),

  /** See `projectCreateSchema` — the same five columns, since prompt 14 gave this table a
   *  gallery too. The alt rule is cross-field and lives on the dashboard's schemas. */
  coverImage: imagePathWrite,
  coverAltEn: z.string().nullable(),
  coverAltFa: z.string().nullable(),
  galleryEn: z.array(galleryItemWriteSchema),
  galleryFa: z.array(galleryItemWriteSchema),

  /** The fact rows (prompt 21). Label ids are checked by the action — see `projectCreateSchema`. */
  credits: z.array(creditWriteSchema),
  /** The videos, in order (prompt 26). A stored video path each; see `./video`. */
  videos: z.array(videoItemWriteSchema),

  /** The page's layout (prompt 28), and its section order: a permutation, or `null` for the default. */
  layout: layoutWrite,
  sectionOrder: sectionOrderWrite(MEDIA_SECTION_KEYS),
  /** Whether the page shows the cover (prompt 31). Required, like the layout keys. */
  showCover: showCoverWrite,
});

export type MediaCreate = z.infer<typeof mediaCreateSchema>;

export const mediaUpdateSchema = mediaCreateSchema.partial();

export type MediaUpdate = z.infer<typeof mediaUpdateSchema>;
