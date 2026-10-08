// src/modules/dashboard/schemas/project-form.ts
/**
 * The project editor's contract: what the browser types against, what the action
 * re-validates, and the mapping between a database row and a set of form values.
 *
 * ─── TWO SCHEMAS, ONE SET OF BOUNDS ───────────────────────────────────────────────
 * `projectFormSchema` carries user-facing copy and is what `zodResolver` runs per
 * keystroke. `projectSubmissionSchema` carries none and is what the Server Action parses,
 * because the action is a public HTTP endpoint and the form's validation proves nothing
 * about a hand-written POST.
 *
 * Every bound they share is imported from `@/common/schemas/project`, so neither can drift
 * from the other or from the exact write schema underneath both. `__tests__/agreement.test.ts`
 * asserts they judge the same payloads the same way — prompt 5 shipped this exact bug once
 * (a `min(10)` form in front of a `min(1)` action) and it cost a message the form had
 * already refused.
 *
 * ─── ~~PERSIAN IS OPTIONAL~~ REVERSED IN PROMPT 14: REQUIRED MEANS BOTH ───────────
 * The title is required, and it is required in ENGLISH AND IN PERSIAN. Every other field
 * on this form is optional on both sides, exactly as before.
 *
 * What is gone is `withPersianFallback`, which used to write the English value into an
 * empty `_fa` column on the way to the database. Prompt 6 took that trade because
 * requiring both would "block the studio from publishing until somebody had translated
 * it" — a real cost, and the wrong answer to it. Refusing the SAVE achieves the same
 * protection without the damage: the editor is told at the field, before anything is
 * stored, instead of ending up with a Persian column holding English that nothing
 * afterwards can distinguish from a translation.
 *
 * The read path is unaffected and still needs no fallback branch — `pickLocale` stays two
 * lines — because a required column can no longer be empty. Every row already in the
 * database was written by the old path and therefore has both columns populated
 * (verified per table before this shipped; see AGENTS.md).
 *
 * ─── ~~THE TAXONOMY FIELDS~~ THE FILTERS (prompt 24) ──────────────────────────────
 * ~~`types`, `status` and `scale` were `z.enum(...)` … non-empty STRINGS here now~~ — prompt 9
 * made the values rows; prompt 24 made the AXES rows too. `types`, `status`, `scale` and `year`
 * are gone from both schemas and replaced by ONE field, `filters: Record<string, string[]>`,
 * keyed by the subject's axes (`./filters-form`). Which keys exist, which are required and
 * which values are terms is checked against the tables — in the browser by `requireFilters`,
 * on the server by `checkFilters` — because a compile-time list of axes is the wrong check
 * for axes an editor adds.
 *
 * `area`, `location_*` and `client_*` are gone too: they are fact rows (`credits`) since
 * migration 0008. The submission is still `strictObject`, so a POST carrying any retired key
 * is REFUSED, not ignored — and nothing writes those columns any more (AGENTS.md, D3).
 *
 * ─── WHY `sortOrder` IS ABSENT ────────────────────────────────────────────────────
 * Position is not a field anyone types. It is owned by the reorder control on the list
 * screen, and `createProject` places a new record first. A number input for it would let
 * one editor's save silently displace another project.
 */
import { z } from 'zod';
import {
  PROJECT_SLUG_PATTERN,
  type ProjectCreate,
  type ProjectRow,
} from '@/common/schemas/project';
import type { FilterAxisRow } from '@/common/schemas/filter-axis';
import {
  galleryField,
  imagePathField,
  requireAltWithImage,
  toGalleryColumns,
  toGalleryFormItems,
  toNullableAlt,
  toNullablePath,
} from './image';
import { requiredText } from './shared';
import {
  creditsFormField,
  creditsSubmissionField,
  toCreditColumns,
  toCreditFormItems,
} from './credit-form';
import { filtersFormField, filtersSubmissionField, toFilterFormValues } from './filters-form';

/* ────────────────────────────────────────────────────────────────────────────────
   The form schema — carries copy
   ──────────────────────────────────────────────────────────────────────────────── */

/**
 * `.superRefine` rather than `.refine`, because the rule raises SEVERAL issues on SEVERAL
 * fields — an image with neither description named is two errors on two boxes, not one
 * message at the top of the form. See `./image`.
 */
export const projectFormSchema = z
  .object({
    slug: z
      .string()
      .min(1, 'A slug is required.')
      .regex(
        PROJECT_SLUG_PATTERN,
        'Lowercase words separated by single hyphens — qeytarieh-08-residence.',
      ),
    /**
     * The value on every axis (prompt 24) — see `./filters-form`. The rules that need the
     * axes are refined on by `ProjectForm` (`requireFilters`), which has them as a prop.
     */
    filters: filtersFormField,

    // The title is the only required piece of content — and since prompt 14 it is
    // required in BOTH languages. See the header.
    titleEn: requiredText('An English title is required.'),
    titleFa: requiredText(
      'A Persian title is required — it is no longer copied from the English one on save.',
    ),
    blurbEn: z.string(),
    blurbFa: z.string(),
    descriptionEn: z.string(),
    descriptionFa: z.string(),

    /**
     * THE PHOTOGRAPHS (prompt 10). `''` is "no cover", which is the state of the whole
     * archive today and stays a valid record — the card and the detail page fall back to the
     * generated drawing.
     */
    coverImage: imagePathField,
    coverAltEn: z.string(),
    coverAltFa: z.string(),
    gallery: galleryField,

    /** The fact rows (prompt 21): a label from `fact_labels` and a value in each language. */
    credits: creditsFormField,
  })
  .superRefine(requireAltWithImage);

/**
 * Input and output are the SAME type, because nothing in `projectFormSchema` transforms. That
 * is what lets the generic form scaffold carry one type parameter instead of two.
 */
export type ProjectFormValues = z.infer<typeof projectFormSchema>;

/**
 * The fields this form renders — the allow-list `applyFieldErrors` binds against. The axes'
 * own controls (`filters.type`, `filters.status.0`, …) are data, so `ProjectForm` appends
 * them (`filterFieldName`); `filters` itself catches a 422 about a key that names no axis.
 */
export const PROJECT_FORM_FIELDS = [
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
] as const satisfies ReadonlyArray<keyof ProjectFormValues>;

/**
 * Every field present and non-`undefined`. Mandatory, not tidiness: a field that starts
 * `undefined` mounts uncontrolled and flips controlled on the first `reset()`, which React
 * warns about and which leaves selects stuck on their placeholder. It is also what makes
 * `isDirty` mean anything — the flag compares against these.
 *
 * `filters` starts EMPTY: the axes are rows, so `ProjectForm` fills it before it mounts
 * (`newFilterFormValues` — a required single axis opens on its first term, a required year on
 * this year), and `requireFilters` makes leaving a required one empty a validation error.
 */
export const EMPTY_PROJECT_FORM: ProjectFormValues = {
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
};

/**
 * A stored row -> the values the edit form mounts with.
 *
 * THE ROW'S FILTER VALUES ARE CARRIED THROUGH UNTOUCHED, and that is a change from prompt
 * 6, which filtered `types` against the frozen array and substituted a default for an
 * unrecognized `status` or `scale`. Both were silent rewrites: opening a project and saving
 * it — without touching a taxonomy field — could change what it said.
 *
 * `axes` are the subject's axes (prompt 24): every axis the form renders gets a value, and a
 * hidden axis the record holds a value on keeps it (`toFilterFormValues`). The form merges
 * the values into its option lists (`withCurrentValues`), so a value with no term is
 * DISPLAYED and preserved rather than dropped through a control that never rendered it.
 */
export function toProjectFormValues(
  row: ProjectRow,
  axes: readonly FilterAxisRow[] = [],
): ProjectFormValues {
  return {
    slug: row.slug,
    filters: toFilterFormValues(row.filters, axes),
    titleEn: row.titleEn,
    titleFa: row.titleFa,
    blurbEn: row.blurbEn,
    blurbFa: row.blurbFa,
    descriptionEn: row.descriptionEn,
    descriptionFa: row.descriptionFa,
    // `?? ''` on every one: the columns are nullable and a controlled input handed `null`
    // mounts uncontrolled, which is the flip `references/07-forms.md` warns about.
    coverImage: row.coverImage ?? '',
    coverAltEn: row.coverAltEn,
    coverAltFa: row.coverAltFa,
    gallery: toGalleryFormItems(row.galleryEn, row.galleryFa),
    credits: toCreditFormItems(row.credits),
  };
}

/* ────────────────────────────────────────────────────────────────────────────────
   The submission schema — carries no copy
   ──────────────────────────────────────────────────────────────────────────────── */

/**
 * What every project write action parses. `strictObject`, so an unexpected key is refused
 * rather than tolerated — a write body that carries `sortOrder` or `id` is either tampering
 * or a mass-assignment attempt, and neither is an additive release.
 *
 * The messages inside are zod's own defaults, in English, and they are not shown to anyone:
 * the dashboard's interface language is English (AGENTS.md), so a 422 that reaches the form
 * is bound onto the field by NAME through `applyFieldErrors`, exactly as the public contact
 * form does. What matters at this boundary is which key failed, not what the sentence says.
 */
export const projectSubmissionSchema = z
  .strictObject({
    slug: z.string().min(1).regex(PROJECT_SLUG_PATTERN),
    /** Checked against `filter_axes` and `taxonomy_terms` by the action (`checkFilters`). */
    filters: filtersSubmissionField,

    titleEn: requiredText('required'),
    titleFa: requiredText('required'),
    blurbEn: z.string(),
    blurbFa: z.string(),
    descriptionEn: z.string(),
    descriptionFa: z.string(),

    /** Same three plus the list. The alt rule below is the same one the form applies. */
    coverImage: imagePathField,
    coverAltEn: z.string(),
    coverAltFa: z.string(),
    gallery: galleryField,

    /**
     * The fact rows (prompt 21). The bulk importer posts them here too, so a sheet's "Lead
     * Architect" line passes the same rule a hand-entered row does. Each `labelId` is checked
     * against `fact_labels` by the action after this parse.
     */
    credits: creditsSubmissionField,
  })
  .superRefine(requireAltWithImage);

export type ProjectSubmission = z.output<typeof projectSubmissionSchema>;

/**
 * The parsed submission -> the exact write payload the service takes.
 *
 * ─── IT WAS `withPersianFallback`, AND IT NO LONGER FALLS BACK ────────────────────
 * Renamed in prompt 14 along with the behaviour: a function called `withPersianFallback`
 * that applies no fallback is the kind of name that survives three prompts and misleads
 * every reader of them. Every value now goes to its own column unchanged, and NOTHING is
 * copied between locales — the schema above refuses an empty required Persian field
 * instead, at the field, before anything is stored.
 *
 * Values are still never trimmed on the way to the database. Several seeded Persian values
 * carry meaningful zero-width non-joiners (AGENTS.md); the `.trim()` that survives lives in
 * the emptiness TESTS in `./image`, never on a stored value.
 *
 * The return type is checked by the compiler against the exact write schema's inferred
 * type, so a field added to `projectCreateSchema` and forgotten here is a build error
 * rather than a column that silently stays at its default.
 */
export function toProjectColumns(input: ProjectSubmission): Omit<ProjectCreate, 'sortOrder'> {
  return {
    slug: input.slug,
    filters: input.filters,
    titleEn: input.titleEn,
    titleFa: input.titleFa,
    blurbEn: input.blurbEn,
    blurbFa: input.blurbFa,
    descriptionEn: input.descriptionEn,
    descriptionFa: input.descriptionFa,

    /**
     * Alt text was the ONE field that never fell back; since prompt 14 nothing does. The
     * argument that made it special — a populated column is indistinguishable from a
     * translated one — turned out to be the general argument. See `./image`'s header.
     */
    coverImage: toNullablePath(input.coverImage),
    coverAltEn: toNullableAlt(input.coverAltEn),
    coverAltFa: toNullableAlt(input.coverAltFa),
    ...toGalleryColumns(input.gallery),
    credits: toCreditColumns(input.credits),
  };
}

/* ────────────────────────────────────────────────────────────────────────────────
   Layout metadata — what the form renders, and how
   ──────────────────────────────────────────────────────────────────────────────── */

/**
 * The translated fields, as English/Persian PAIRS — title, blurb, description, in that order,
 * which is the form's order since prompt 24 (location and client are fact rows now).
 *
 * Driving the form from this list rather than writing ten inputs by hand is what makes the
 * side-by-side layout a property of the data model instead of a template that has to be
 * remembered. Add a translated column to `projects` and it appears in the editor by adding
 * one entry here — and it is impossible to add the English half and forget the Persian one,
 * which is the mistake the pair-shaped type prevents.
 *
 * `multiline` chooses a textarea over an input. `rows` differ because a description is
 * paragraphs and a blurb is a sentence.
 */
export const PROJECT_LOCALE_FIELDS = [
  { label: 'Title', en: 'titleEn', fa: 'titleFa', multiline: false, required: true },
  { label: 'Blurb', en: 'blurbEn', fa: 'blurbFa', multiline: true, rows: 3 },
  { label: 'Description', en: 'descriptionEn', fa: 'descriptionFa', multiline: true, rows: 8 },
] as const satisfies ReadonlyArray<{
  label: string;
  en: keyof ProjectFormValues;
  fa: keyof ProjectFormValues;
  multiline: boolean;
  rows?: number;
  required?: boolean;
}>;
