// src/modules/dashboard/schemas/design-work-form.ts
/**
 * The design-work editor's contract. Same two-schema shape as `project-form.ts` — a form
 * schema carrying copy, a submission schema that does not — for the same reason: the form
 * validates a keystroke ago with a localized schema, and that proves nothing to an action
 * reachable directly over HTTP.
 *
 * ─── ~~PERSIAN IS OPTIONAL~~ REVERSED IN PROMPT 14 ────────────────────────────────
 * The title is required in both languages, and nothing is copied between them any more —
 * see `project-form.ts`'s header for the argument, which is identical here.
 *
 * ─── PROMPT 24: SLUG, FILTERS, TITLE / BLURB / DESCRIPTION, FACTS, PHOTOGRAPHS ────
 * `category`, `status` and `year` are gone and replaced by `filters`, keyed by the subject's
 * axes (`./filters-form`) and checked against the tables; see `project-form.ts`. Client,
 * scope, materials and the team list are fact rows since migration 0008, and the free-text
 * "Other facts" (`factsEn` / `factsFa`) are retired with their columns — so the team's and
 * the facts' `requireTranslatedList` went with them. The submission is `strictObject`: a POST
 * carrying any retired key is refused.
 *
 * ─── PROMPT 27: THE PDF ───────────────────────────────────────────────────────────
 * `pdfFile` is the work's one PDF, a stored path or `''` for none (`./pdf`), written as
 * `null` when empty. Optional: a work with no PDF has no PDF section.
 *
 * ─── PROMPT 28: THE LAYOUT ────────────────────────────────────────────────────────
 * `layout` ('vertical' | 'split') and `sectionOrder` (every key of `DESIGN_SECTION_KEYS`,
 * once) — see `./detail-layout-form`. The order is written as NULL when it is the default.
 *
 * ─── PROMPT 31: THE COVER SWITCH ──────────────────────────────────────────────────
 * `showCover`, a boolean, `true` by default: whether the public page shows the cover.
 */
import { z } from 'zod';
import type { DesignWorkCreate, DesignWorkRow } from '@/common/schemas/design-work';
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
import { pdfPathField } from './pdf';
import { DESIGN_SECTION_KEYS, toSectionOrderColumn } from '@/common/schemas/detail-layout';
import { layoutField, sectionOrderField, showCoverField } from './detail-layout-form';

export const DESIGN_WORK_SLUG_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

/* ────────────────────────────────────────────────────────────────────────────────
   The form schema — carries copy
   ──────────────────────────────────────────────────────────────────────────────── */

export const designWorkFormSchema = z
  .object({
    slug: z
      .string()
      .min(1, 'A slug is required.')
      .regex(DESIGN_WORK_SLUG_PATTERN, 'Lowercase words separated by single hyphens.'),
    /** The value on every axis (prompt 24) — see `./filters-form`. */
    filters: filtersFormField,

    titleEn: requiredText('An English title is required.'),
    titleFa: requiredText(
      'A Persian title is required — it is no longer copied from the English one on save.',
    ),
    blurbEn: z.string(),
    blurbFa: z.string(),
    descriptionEn: z.string(),
    descriptionFa: z.string(),

    /** THE PHOTOGRAPHS (prompt 10). `''` is "no cover" and stays a valid record. */
    coverImage: imagePathField,
    coverAltEn: z.string(),
    coverAltFa: z.string(),
    gallery: galleryField,

    /** The fact rows (prompt 21) — see `./credit-form`. */
    credits: creditsFormField,

    /** THE PDF (prompt 27). `''` is "no PDF" and stays a valid record. */
    pdfFile: pdfPathField,

    /** THE PAGE'S LAYOUT (prompt 28) — see `./detail-layout-form`. */
    layout: layoutField,
    sectionOrder: sectionOrderField(DESIGN_SECTION_KEYS),
    /** The cover switch (prompt 31) — see `./detail-layout-form`. */
    showCover: showCoverField,
  })
  .superRefine(requireAltWithImage);

export type DesignWorkFormValues = z.infer<typeof designWorkFormSchema>;

/** The allow-list; the axes' own controls are appended by `DesignWorkForm` — see `project-form.ts`. */
export const DESIGN_WORK_FORM_FIELDS = [
  'slug',
  'filters',
  'titleEn',
  'titleFa',
  'blurbEn',
  'blurbFa',
  'descriptionEn',
  'descriptionFa',
  'coverImage',
  'coverAltEn',
  'coverAltFa',
  'gallery',
  'credits',
  'pdfFile',
  'layout',
  'sectionOrder',
  'showCover',
] as const satisfies ReadonlyArray<keyof DesignWorkFormValues>;

/** `filters` starts empty; `DesignWorkForm` fills it before it mounts (`newFilterFormValues`). */
export const EMPTY_DESIGN_WORK_FORM: DesignWorkFormValues = {
  slug: '',
  filters: {},
  titleEn: '',
  titleFa: '',
  blurbEn: '',
  blurbFa: '',
  descriptionEn: '',
  descriptionFa: '',
  coverImage: '',
  coverAltEn: '',
  coverAltFa: '',
  gallery: [],
  credits: [],
  pdfFile: '',
  layout: 'vertical',
  sectionOrder: [...DESIGN_SECTION_KEYS],
  showCover: true,
};

/** A stored row -> the edit form's values. Filter values carried through — see `toProjectFormValues`. */
export function toDesignWorkFormValues(
  row: DesignWorkRow,
  axes: readonly FilterAxisRow[] = [],
): DesignWorkFormValues {
  return {
    slug: row.slug,
    filters: toFilterFormValues(row.filters, axes),
    titleEn: row.titleEn,
    titleFa: row.titleFa,
    blurbEn: row.blurbEn,
    blurbFa: row.blurbFa,
    descriptionEn: row.descriptionEn,
    descriptionFa: row.descriptionFa,
    // `?? ''` — the columns are nullable and a controlled input handed `null` mounts
    // uncontrolled, which is the flip `references/07-forms.md` warns about.
    coverImage: row.coverImage ?? '',
    coverAltEn: row.coverAltEn,
    coverAltFa: row.coverAltFa,
    gallery: toGalleryFormItems(row.galleryEn, row.galleryFa),
    credits: toCreditFormItems(row.credits),
    // `?? ''` for the reason `coverImage` gives: NULL on every row older than migration 0010.
    pdfFile: row.pdfFile ?? '',
    // Already a full order: the read schema normalised it (`sectionOrderColumn`).
    layout: row.layout,
    sectionOrder: row.sectionOrder,
    showCover: row.showCover,
  };
}

/* ────────────────────────────────────────────────────────────────────────────────
   The submission schema — carries no copy
   ──────────────────────────────────────────────────────────────────────────────── */

export const designWorkSubmissionSchema = z
  .strictObject({
    slug: z.string().min(1).regex(DESIGN_WORK_SLUG_PATTERN),
    /** Checked against `filter_axes` and `taxonomy_terms` by the action (`checkFilters`). */
    filters: filtersSubmissionField,

    titleEn: requiredText('required'),
    titleFa: requiredText('required'),
    blurbEn: z.string(),
    blurbFa: z.string(),
    descriptionEn: z.string(),
    descriptionFa: z.string(),

    coverImage: imagePathField,
    coverAltEn: z.string(),
    coverAltFa: z.string(),
    gallery: galleryField,

    /** The fact rows (prompt 21). Label ids are checked by the action after the parse. */
    credits: creditsSubmissionField,

    /** The PDF (prompt 27): `''` or a stored PDF path. */
    pdfFile: pdfPathField,

    /** The layout (prompt 28): the enum, and a permutation of the section keys. */
    layout: layoutField,
    sectionOrder: sectionOrderField(DESIGN_SECTION_KEYS),
    /** The cover switch (prompt 31) — see `./detail-layout-form`. */
    showCover: showCoverField,
  })
  .superRefine(requireAltWithImage);

export type DesignWorkSubmission = z.output<typeof designWorkSubmissionSchema>;

/** The parsed submission -> the write payload. Nothing is copied between locales; see
 *  `project-form.ts`'s `toProjectColumns` for why this stopped being `withPersianFallback`. */
export function toDesignWorkColumns(
  input: DesignWorkSubmission,
): Omit<DesignWorkCreate, 'sortOrder'> {
  return {
    slug: input.slug,
    filters: input.filters,
    titleEn: input.titleEn,
    titleFa: input.titleFa,
    blurbEn: input.blurbEn,
    blurbFa: input.blurbFa,
    descriptionEn: input.descriptionEn,
    descriptionFa: input.descriptionFa,

    /** Alt text was the one field that never fell back; since prompt 14 nothing does. */
    coverImage: toNullablePath(input.coverImage),
    coverAltEn: toNullableAlt(input.coverAltEn),
    coverAltFa: toNullableAlt(input.coverAltFa),
    ...toGalleryColumns(input.gallery),
    credits: toCreditColumns(input.credits),
    /** `''` -> `null`: an empty field clears the column rather than writing an empty path. */
    pdfFile: toNullablePath(input.pdfFile),
    layout: input.layout,
    /** The default order -> `null`, so an untouched record follows the default. */
    sectionOrder: toSectionOrderColumn(DESIGN_SECTION_KEYS, input.sectionOrder),
    showCover: input.showCover,
  };
}

/* ────────────────────────────────────────────────────────────────────────────────
   Layout metadata — what the form renders, and how
   ──────────────────────────────────────────────────────────────────────────────── */

/** Title, blurb, description — the form's order since prompt 24; see `PROJECT_LOCALE_FIELDS`. */
export const DESIGN_WORK_LOCALE_FIELDS = [
  { label: 'Title', en: 'titleEn', fa: 'titleFa', multiline: false, required: true },
  { label: 'Blurb', en: 'blurbEn', fa: 'blurbFa', multiline: true, rows: 3 },
  { label: 'Description', en: 'descriptionEn', fa: 'descriptionFa', multiline: true, rows: 8 },
] as const satisfies ReadonlyArray<{
  label: string;
  en: keyof DesignWorkFormValues;
  fa: keyof DesignWorkFormValues;
  multiline: boolean;
  rows?: number;
  required?: boolean;
}>;
