// src/common/schemas/filter-axis.ts
/**
 * The contract for `filter_axes` (prompt 24) — the filter AXES of each subject, as rows.
 *
 * Until prompt 24 an axis was a constant (`SUBJECT_AXES` in `./taxonomy`) and a COLUMN of its
 * content table, so adding one — "Region" on the projects rail — was a schema change, a
 * migration and a screen. Now it is a row an editor adds on the subject's own list page, and a
 * record's values live in its `filters` JSON column under the axis's `key` (`./filters`).
 *
 * ─── KEY AND KIND ARE IMMUTABLE (AGENTS.md, prompt 24, D2) ────────────────────────
 * `key` is the URL parameter and the key inside every record's `filters`; `kind` decides how
 * those values are read. Changing either would reinterpret every stored value behind a green
 * toast — the argument that made a term's `value` immutable in prompt 9. So both are on the
 * CREATE schema and on no update schema, and the update submission's `strictObject` refuses
 * them rather than ignoring them.
 *
 * ─── READ SCHEMA: TOLERANT LEAVES, STRICT SHAPE ───────────────────────────────────
 * `subject` is a plain string on the way out, as in `./taxonomy`: a row a shell left behind
 * must not blank the editor. `kind` degrades an unknown value to `single`, the kind that asks
 * least of the values it reads.
 */
import { z } from 'zod';
import { tolerantEnum } from './helpers';
import { pickLocale, type Locale } from './locale';
import { taxonomySubjectEnum } from './taxonomy';

/* ── Kinds, and the key ───────────────────────────────────────────────────────── */

/**
 *  - `multi`  several terms per record (a project's types). A checkbox group; the rail
 *             matches with `includes`.
 *  - `single` one term (status, scale, category). A select; the rail matches with equality.
 *  - `year`   a four-digit year, NOT term-backed. A number input; the rail's options are the
 *             years the records carry, newest first.
 */
export const filterAxisKindValues = ['single', 'multi', 'year'] as const;
export const filterAxisKindEnum = z.enum(filterAxisKindValues);
export type FilterAxisKind = (typeof filterAxisKindValues)[number];

/** Whether an axis's values are terms in `taxonomy_terms`. A year is not. */
export const isTermKind = (kind: FilterAxisKind): boolean => kind === 'single' || kind === 'multi';

/**
 * The key: the URL parameter (`?region=north`) and the key in `filters`. Lowercase ASCII, so
 * it survives a URL untouched and can never collide with the list's own parameters by case.
 */
export const FILTER_AXIS_KEY_PATTERN = /^[a-z][a-z0-9-]*$/;

/**
 * Keys an axis may not take, because a URL or a table that carries axis keys already uses
 * them: the dashboard list's search and sort parameters (`q`, `sort`, `dir`), and the lists'
 * own column keys (`title`, `slug`, `order`, `actions`, media's `project`) — an axis column
 * shares their namespace in `?sort=`. An axis named `sort` would silently turn every filtered
 * list's sort into a filter.
 */
export const RESERVED_FILTER_AXIS_KEYS: readonly string[] = [
  'q',
  'sort',
  'dir',
  'title',
  'slug',
  'order',
  'actions',
  'project',
];

/**
 * The bounds of a `year` axis's value — the importer's `YEAR_MIN` / `YEAR_MAX` and the old
 * year columns' write schemas, kept.
 */
export const FILTER_YEAR_MIN = 1900;
export const FILTER_YEAR_MAX = 2200;

/** A year value as stored: four digits, in bounds. */
export function isFilterYear(value: string): boolean {
  if (!/^\d{4}$/.test(value)) return false;
  const year = Number(value);
  return year >= FILTER_YEAR_MIN && year <= FILTER_YEAR_MAX;
}

/* ── The row ──────────────────────────────────────────────────────────────────── */

export const filterAxisRowSchema = z.object({
  id: z.number(),
  subject: z.string(),
  key: z.string(),
  labelEn: z.string(),
  labelFa: z.string(),
  kind: tolerantEnum(filterAxisKindValues, 'single'),
  required: z.boolean(),
  sortOrder: z.number(),
  visible: z.boolean(),
  createdAt: z.date(),
  updatedAt: z.date(),
});

export type FilterAxisRow = z.infer<typeof filterAxisRowSchema>;

/* ── The writes — exact ───────────────────────────────────────────────────────── */

export const filterAxisCreateSchema = z.object({
  subject: taxonomySubjectEnum,
  key: z
    .string()
    .regex(FILTER_AXIS_KEY_PATTERN)
    .refine(key => !RESERVED_FILTER_AXIS_KEYS.includes(key)),
  labelEn: z.string().min(1),
  labelFa: z.string().min(1),
  kind: filterAxisKindEnum,
  required: z.boolean(),
  sortOrder: z.number().int(),
  visible: z.boolean(),
});

export type FilterAxisCreate = z.infer<typeof filterAxisCreateSchema>;

/** No `subject`, `key` or `kind`: see the header. The reorder writes only `sortOrder`. */
export const filterAxisUpdateSchema = filterAxisCreateSchema
  .omit({ subject: true, key: true, kind: true })
  .partial();

export type FilterAxisUpdate = z.infer<typeof filterAxisUpdateSchema>;

/* ── Reading one ──────────────────────────────────────────────────────────────── */

/** An axis's label in one locale — a column pair, so a pick. */
export function filterAxisLabel(
  axis: Pick<FilterAxisRow, 'labelEn' | 'labelFa'>,
  locale: Locale,
): string {
  return pickLocale(locale, axis.labelEn, axis.labelFa);
}

/**
 * What the public side needs to know about every axis of a subject, visible or not: which
 * keys a URL may filter on and how to match them. A HIDDEN axis still filters for someone
 * holding its URL — prompt 9's rule for terms, applied to axes — so the page needs its key
 * even though the rail does not render it.
 */
export interface FilterAxisSpec {
  key: string;
  kind: FilterAxisKind;
}

/** One option on a rail group, its label already resolved (term → catalog → raw). */
export interface FilterOption {
  value: string;
  label: string;
}

/** One group of a public rail: one VISIBLE axis, its options in rail order. */
export interface FilterGroup {
  key: string;
  label: string;
  kind: FilterAxisKind;
  options: FilterOption[];
}

/**
 * Everything a public index needs to filter: the rail's groups, and every axis's key and kind
 * (hidden ones included) for reading the URL. What `getProjectFilters` and its two siblings
 * return.
 */
export interface FilterTaxonomy {
  axes: FilterAxisSpec[];
  groups: FilterGroup[];
}

/**
 * One row of a detail page's facts table that comes from an axis (prompt 24): the axis label
 * in the page's locale, and the record's values on it, each already labelled. The component
 * joins a `multi` axis with `list()` and shapes a `year` with `num()`.
 */
export interface FilterFact {
  key: string;
  label: string;
  kind: FilterAxisKind;
  values: string[];
}
