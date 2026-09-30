// src/modules/dashboard/schemas/media-form.ts
/**
 * The media editor's contract. Same shape as `design-work-form.ts`, with one field that has
 * no counterpart anywhere else in the dashboard: `projectSlug`.
 *
 * ─── THE RELATED-PROJECT FIELD IS A SELECT, NOT A TEXT INPUT ──────────────────────
 * `references/07-forms.md`'s rule against a free-text field for a value that must match a
 * real record applies here precisely: a typo in a hand-typed slug produces a dead link on
 * the public media detail page, which prompt 5 built the "resolve the link before
 * rendering it, tolerate a miss" behaviour specifically to avoid at READ time — the
 * WRITE side should not manufacture the very typo that behaviour exists to survive. The
 * options come from `listProjectRows()`, called by the ROUTE (a Server Component) and
 * passed down as props, because this is a `'use client'` form and `project-service` is
 * `server-only`.
 *
 * The HTML `<select>` element cannot hold a `null` value, so the form spells "no related
 * project" as `''` and the submission schema converts that to `null` on the way in —
 * `MediaCreate.projectSlug` is `string | null`, matching the nullable column.
 *
 * ─── PROMPT 24: SLUG, FILTERS, TITLE / BLURB / EXCERPT / CONTEXT, FACTS, PHOTOGRAPHS ──
 * `type` and `year` are gone and replaced by `filters` (`./filters-form`); outlet and author
 * are fact rows since migration 0008, and the free-text "Other facts" are retired with their
 * columns. Media has no description column, so its prose is the EXCERPT and the CONTEXT, kept
 * after the blurb (AGENTS.md, prompt 24, D4): they are prose, not facts. The submission is
 * `strictObject`: a POST carrying any retired key is refused.
 *
 * ─── PROMPT 26: VIDEOS ────────────────────────────────────────────────────────────
 * `videos` is one ordered list of `{ path, poster, captionEn, captionFa }` rows — see
 * `./video`. Like the gallery, its order is a field of the record and is saved with it.
 *
 * ─── PROMPT 28: THE LAYOUT ────────────────────────────────────────────────────────
 * `layout` ('vertical' | 'split') and `sectionOrder` (every key of `MEDIA_SECTION_KEYS`,
 * once) — see `./detail-layout-form`. The order is written as NULL when it is the default.
 *
 * ─── PROMPT 31: THE COVER SWITCH ──────────────────────────────────────────────────
 * `showCover`, a boolean, `true` by default: whether the public page shows the cover.
 */
import { z } from 'zod';
import type { MediaCreate, MediaRow } from '@/common/schemas/media';
import type { FilterAxisRow } from '@/common/schemas/filter-axis';
import { requiredText } from './shared';
import {
  galleryField,
  imagePathField,
  requireAltWithImage,
  toGalleryColumns,
  toGalleryFormItems,
  toNullableAlt,
  toNullablePath,
} from './image';
import {
  creditsFormField,
  creditsSubmissionField,
  toCreditColumns,
  toCreditFormItems,
} from './credit-form';
import { filtersFormField, filtersSubmissionField, toFilterFormValues } from './filters-form';
import { toVideoColumn, toVideoFormItems, videosField } from './video';
import { MEDIA_SECTION_KEYS, toSectionOrderColumn } from '@/common/schemas/detail-layout';
import { layoutField, sectionOrderField, showCoverField } from './detail-layout-form';

export const MEDIA_SLUG_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

/** The sentinel the `<select>` sends for "no related project". */
export const NO_RELATED_PROJECT = '';

/* ────────────────────────────────────────────────────────────────────────────────
   The form schema — carries copy
   ──────────────────────────────────────────────────────────────────────────────── */

export const mediaFormSchema = z
  .object({
    slug: z
      .string()
      .min(1, 'A slug is required.')
      .regex(MEDIA_SLUG_PATTERN, 'Lowercase words separated by single hyphens.'),
    /** The value on every axis (prompt 24) — see `./filters-form`. */
    filters: filtersFormField,
    /** `''` = no related project, matching `NO_RELATED_PROJECT`. */
    projectSlug: z.string(),

    titleEn: requiredText('An English title is required.'),
    titleFa: requiredText(
      'A Persian title is required — it is no longer copied from the English one on save.',
    ),
    blurbEn: z.string(),
    blurbFa: z.string(),
    excerptEn: z.string(),
    excerptFa: z.string(),
    contextEn: z.string(),
    contextFa: z.string(),

    /** A COVER AND A GALLERY, since prompt 14. */
    coverImage: imagePathField,
    coverAltEn: z.string(),
    coverAltFa: z.string(),
    gallery: galleryField,

    /** The fact rows (prompt 21) — see `./credit-form`. */
    credits: creditsFormField,

    /** The videos, in play order (prompt 26) — see `./video`. */
    videos: videosField,

    /** THE PAGE'S LAYOUT (prompt 28) — see `./detail-layout-form`. */
    layout: layoutField,
    sectionOrder: sectionOrderField(MEDIA_SECTION_KEYS),
    /** The cover switch (prompt 31) — see `./detail-layout-form`. */
    showCover: showCoverField,
  })
  .superRefine(requireAltWithImage);

export type MediaFormValues = z.infer<typeof mediaFormSchema>;

/** The allow-list; the axes' own controls are appended by `MediaForm` — see `project-form.ts`. */
export const MEDIA_FORM_FIELDS = [
  'slug',
  'filters',
  'projectSlug',
  'titleEn',
  'titleFa',
  'blurbEn',
  'blurbFa',
  'excerptEn',
  'excerptFa',
  'contextEn',
  'contextFa',
  'coverImage',
  'coverAltEn',
  'coverAltFa',
  'gallery',
  'credits',
  'videos',
  'layout',
  'sectionOrder',
  'showCover',
] as const satisfies ReadonlyArray<keyof MediaFormValues>;

/** `filters` starts empty; `MediaForm` fills it before it mounts (`newFilterFormValues`). */
export const EMPTY_MEDIA_FORM: MediaFormValues = {
  slug: '',
  filters: {},
  projectSlug: NO_RELATED_PROJECT,
  titleEn: '',
  titleFa: '',
  blurbEn: '',
  blurbFa: '',
  excerptEn: '',
  excerptFa: '',
  contextEn: '',
  contextFa: '',
  coverImage: '',
  coverAltEn: '',
  coverAltFa: '',
  gallery: [],
  credits: [],
  videos: [],
  layout: 'vertical',
  sectionOrder: [...MEDIA_SECTION_KEYS],
  showCover: true,
};

/** A stored row -> the edit form's values. Filter values carried through — see `toProjectFormValues`. */
export function toMediaFormValues(
  row: MediaRow,
  axes: readonly FilterAxisRow[] = [],
): MediaFormValues {
  return {
    slug: row.slug,
    filters: toFilterFormValues(row.filters, axes),
    projectSlug: row.projectSlug ?? NO_RELATED_PROJECT,
    titleEn: row.titleEn,
    titleFa: row.titleFa,
    blurbEn: row.blurbEn,
    blurbFa: row.blurbFa,
    excerptEn: row.excerptEn,
    excerptFa: row.excerptFa,
    contextEn: row.contextEn,
    contextFa: row.contextFa,
    // `?? ''` — nullable columns, and a controlled input handed `null` mounts uncontrolled.
    coverImage: row.coverImage ?? '',
    coverAltEn: row.coverAltEn,
    coverAltFa: row.coverAltFa,
    gallery: toGalleryFormItems(row.galleryEn, row.galleryFa),
    credits: toCreditFormItems(row.credits),
    videos: toVideoFormItems(row.videos),
    // Already a full order: the read schema normalised it (`sectionOrderColumn`).
    layout: row.layout,
    sectionOrder: row.sectionOrder,
    showCover: row.showCover,
  };
}

/* ────────────────────────────────────────────────────────────────────────────────
   The submission schema — carries no copy
   ──────────────────────────────────────────────────────────────────────────────── */

export const mediaSubmissionSchema = z
  .strictObject({
    slug: z.string().min(1).regex(MEDIA_SLUG_PATTERN),
    /** Checked against `filter_axes` and `taxonomy_terms` by the action (`checkFilters`). */
    filters: filtersSubmissionField,
    projectSlug: z.string().transform(value => (value === NO_RELATED_PROJECT ? null : value)),

    titleEn: requiredText('required'),
    titleFa: requiredText('required'),
    blurbEn: z.string(),
    blurbFa: z.string(),
    excerptEn: z.string(),
    excerptFa: z.string(),
    contextEn: z.string(),
    contextFa: z.string(),

    /** Same three plus the list — see the form schema. */
    coverImage: imagePathField,
    coverAltEn: z.string(),
    coverAltFa: z.string(),
    gallery: galleryField,

    /** The fact rows (prompt 21). Label ids are checked by the action after the parse. */
    credits: creditsSubmissionField,
    /** The videos (prompt 26): a stored video path per row, a poster image or `''`. */
    videos: videosField,

    /** The layout (prompt 28): the enum, and a permutation of the section keys. */
    layout: layoutField,
    sectionOrder: sectionOrderField(MEDIA_SECTION_KEYS),
    /** The cover switch (prompt 31) — see `./detail-layout-form`. */
    showCover: showCoverField,
  })
  .superRefine(requireAltWithImage);

export type MediaSubmission = z.output<typeof mediaSubmissionSchema>;

/** The parsed submission -> the write payload. Nothing is copied between locales; see
 *  `project-form.ts`'s `toProjectColumns` for why this stopped being `withPersianFallback`. */
export function toMediaColumns(input: MediaSubmission): Omit<MediaCreate, 'sortOrder'> {
  return {
    slug: input.slug,
    filters: input.filters,
    projectSlug: input.projectSlug,
    titleEn: input.titleEn,
    titleFa: input.titleFa,
    blurbEn: input.blurbEn,
    blurbFa: input.blurbFa,
    excerptEn: input.excerptEn,
    excerptFa: input.excerptFa,
    contextEn: input.contextEn,
    contextFa: input.contextFa,

    /** Alt text was the one field that never fell back; since prompt 14 nothing does. */
    coverImage: toNullablePath(input.coverImage),
    coverAltEn: toNullableAlt(input.coverAltEn),
    coverAltFa: toNullableAlt(input.coverAltFa),
    ...toGalleryColumns(input.gallery),
    credits: toCreditColumns(input.credits),
    videos: toVideoColumn(input.videos),
    layout: input.layout,
    /** The default order -> `null`, so an untouched record follows the default. */
    sectionOrder: toSectionOrderColumn(MEDIA_SECTION_KEYS, input.sectionOrder),
    showCover: input.showCover,
  };
}

/* ────────────────────────────────────────────────────────────────────────────────
   Layout metadata
   ──────────────────────────────────────────────────────────────────────────────── */

/**
 * Title, blurb, then media's two prose fields, excerpt and context (D4) — the form's order
 * since prompt 24. Outlet and author left for the fact rows.
 */
export const MEDIA_LOCALE_FIELDS = [
  { label: 'Title', en: 'titleEn', fa: 'titleFa', multiline: false, required: true },
  { label: 'Blurb', en: 'blurbEn', fa: 'blurbFa', multiline: true, rows: 3 },
  { label: 'Excerpt', en: 'excerptEn', fa: 'excerptFa', multiline: true, rows: 4 },
  { label: 'Context', en: 'contextEn', fa: 'contextFa', multiline: true, rows: 6 },
] as const satisfies ReadonlyArray<{
  label: string;
  en: keyof MediaFormValues;
  fa: keyof MediaFormValues;
  multiline: boolean;
  rows?: number;
  required?: boolean;
}>;
