// src/common/schemas/filters.ts
/**
 * The `filters` column (prompt 24) on `projects`, `design_works` and `media`: ONE JSON object,
 * `{ [axisKey]: string[] }` — `{"type":["Residential"],"status":["Completed"],"year":["2023"]}`.
 * The keys are `filter_axes.key` (`./filter-axis`); a `single` or `year` axis holds at most
 * one entry, and a year is stored as its string.
 *
 * It replaced the fixed taxonomy columns (`types`, `status`, `scale`, `year`, `category`,
 * media `type`), which are retired: an axis is a row the owner adds now, and a column per
 * axis would be a migration per axis.
 *
 * ─── THE READ TOLERATES EVERYTHING, PER KEY ───────────────────────────────────────
 * NULL (a row written before migration 0008 backfilled it, or by a shell), unparseable JSON,
 * an array where an object belongs, a key whose value is not an array, and a non-string item
 * all read as "no value" — and each is dropped ON ITS OWN, so one bad key never takes the
 * record's other values with it. That is the ban at the foot of AGENTS.md; it is pinned per
 * table, by name, in `__tests__/filters.test.ts`.
 */
import { z } from 'zod';
import { FILTER_AXIS_KEY_PATTERN } from './filter-axis';

/** A record's values, per axis key. */
export type RecordFilters = Record<string, string[]>;

/* ── READ ─────────────────────────────────────────────────────────────────────── */

const isPlainObject = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

export const filtersColumn = z
  .preprocess(value => {
    if (typeof value !== 'string') return value;
    try {
      return JSON.parse(value) as unknown;
    } catch {
      return {};
    }
  }, z.unknown())
  .transform((value): RecordFilters => {
    if (!isPlainObject(value)) return {};
    const out: RecordFilters = {};
    for (const [key, raw] of Object.entries(value)) {
      if (!Array.isArray(raw)) continue;
      const values = raw.filter((item): item is string => typeof item === 'string' && item !== '');
      if (values.length > 0) out[key] = values;
    }
    return out;
  });

/* ── WRITE ────────────────────────────────────────────────────────────────────── */

/**
 * What a write stores. Keys are axis-key shaped; whether each names a real axis of the
 * subject, whether a required axis is present and whether each value is a term is a table
 * lookup, so the write ACTION checks it after this parse (`checkFilters`).
 */
export const filtersWriteSchema = z.record(
  z.string().regex(FILTER_AXIS_KEY_PATTERN),
  z.array(z.string().min(1)),
);

/* ── Reading one value ────────────────────────────────────────────────────────── */

/** The values a record holds on one axis — `[]` for none. */
export function filterValues(filters: RecordFilters, key: string): string[] {
  return filters[key] ?? [];
}
