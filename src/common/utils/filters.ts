// src/common/utils/filters.ts
/**
 * Axis-driven filtering, as URL state — and the rail's and the facts table's rows (prompt 24).
 *
 * WHY THESE LIVE HERE. Until prompt 24 the projects module had its own four-axis helpers
 * (`FILTER_KEYS = ['type', 'status', 'scale', 'year']` and a `matchesFilters` that knew each
 * axis by name) and design and media shared `./facets.ts`'s one-axis pair. The axes are rows
 * now, so all three indexes need the SAME helpers over the SAME axis list — and a module may
 * not import another module, so they are promoted here rather than copied. Pure: no React, no
 * database, testable in milliseconds.
 *
 * ─── THE RULES, CARRIED ACROSS ────────────────────────────────────────────────────
 *  - **One selected value per axis**, as the legacy rail had it; selecting another REPLACES it
 *    and re-selecting the chosen one clears it.
 *  - **`multi` matches with `includes`**, `single` and `year` with equality. Equality on a
 *    multi axis silently drops every record carrying more than one value from every filter —
 *    the bug prompt 4 pinned a test against.
 *  - **The URL is written in AXIS order**, not click order, so one selection has one URL.
 *  - **Nothing is validated against the taxonomy.** An unknown value matches nothing and the
 *    empty state says so; a 404 would turn a stale link into an error. And a HIDDEN axis's
 *    parameter still filters for someone holding the URL — prompt 9's rule for terms — so the
 *    parse reads EVERY axis's key, and only the rail is limited to visible ones.
 *  - **A count excludes its own axis** (`legacy/js/ui/panel.js:715`): the number beside an
 *    option answers "how many would I get if I picked this".
 */
import type { Locale } from '@/common/schemas/locale';
import type { RecordFilters } from '@/common/schemas/filters';
import {
  filterAxisLabel,
  isTermKind,
  type FilterAxisRow,
  type FilterAxisSpec,
  type FilterFact,
  type FilterGroup,
  type FilterTaxonomy,
} from '@/common/schemas/filter-axis';
import { termLabel, type TaxonomyTermRow } from '@/common/schemas/taxonomy';
import { optionsForAxis } from './taxonomy';

/** The raw shape `await searchParams` produces; a repeated key arrives as an array. */
export type RawSearchParams = Record<string, string | string[] | undefined>;

/** One selected value per axis key. */
export type FilterSelection = Record<string, string>;

/** Anything with a `filters` object — a summary, a row. */
interface Filterable {
  filters: RecordFilters;
}

function first(value: string | string[] | undefined): string | undefined {
  const raw = Array.isArray(value) ? value[0] : value;
  const trimmed = raw?.trim();
  return trimmed ? trimmed : undefined;
}

/** Read the selection for every axis out of the query string. Unknown parameters are ignored. */
export function parseFilterSelection(
  searchParams: RawSearchParams,
  axes: readonly FilterAxisSpec[],
): FilterSelection {
  const selection: FilterSelection = {};
  for (const axis of axes) {
    const value = first(searchParams[axis.key]);
    if (value !== undefined) selection[axis.key] = value;
  }
  return selection;
}

/**
 * Whether a record holds `value` on one axis. `multi` is membership; `single` and `year` are
 * equality with the one value the axis holds — a legacy row holding two on a single axis is
 * matched by its first, which is the one the form shows.
 */
function holds(filters: RecordFilters, axis: FilterAxisSpec, value: string): boolean {
  const values = filters[axis.key] ?? [];
  return axis.kind === 'multi' ? values.includes(value) : values[0] === value;
}

export function matchesFilters(
  record: Filterable,
  selection: FilterSelection,
  axes: readonly FilterAxisSpec[],
): boolean {
  return axes.every(axis => {
    const value = selection[axis.key];
    return value === undefined || holds(record.filters, axis, value);
  });
}

export function filterRecords<T extends Filterable>(
  records: readonly T[],
  selection: FilterSelection,
  axes: readonly FilterAxisSpec[],
): T[] {
  return records.filter(record => matchesFilters(record, selection, axes));
}

/** The href that toggles one option, every other axis kept, written in axis order. */
export function toggleFilterHref(
  basePath: string,
  selection: FilterSelection,
  key: string,
  value: string,
  axes: readonly FilterAxisSpec[],
): string {
  const next: FilterSelection = { ...selection };
  if (next[key] === value) delete next[key];
  else next[key] = value;

  const query = new URLSearchParams();
  for (const axis of axes) {
    const selected = next[axis.key];
    if (selected !== undefined) query.set(axis.key, selected);
  }
  const search = query.toString();
  return search ? `${basePath}?${search}` : basePath;
}

/** How many records the option would leave, its own axis's selection set aside. */
export function optionCount(
  records: readonly Filterable[],
  selection: FilterSelection,
  key: string,
  value: string,
  axes: readonly FilterAxisSpec[],
): number {
  const rest: FilterSelection = { ...selection, [key]: value };
  return records.filter(record => matchesFilters(record, rest, axes)).length;
}

export function hasAnyFilter(selection: FilterSelection): boolean {
  return Object.keys(selection).length > 0;
}

/* ── Building the rail and the facts table ─────────────────────────────────────── */

/**
 * The third step of a label's degradation: term label -> THIS -> the raw value. The service
 * passes the message catalog's `term()` for the axes the catalog has a group for (the seeded
 * ones); for any other axis it returns the value itself.
 */
export type CatalogFallback = (axisKey: string, value: string) => string;

/** A year axis's options: the years the records carry, newest first, as strings. */
export function yearOptions(present: readonly string[]): string[] {
  return [...new Set(present)].sort((a, b) => Number(b) - Number(a));
}

/**
 * A subject's public filter taxonomy: every axis's key and kind (for reading the URL), and one
 * rail group per VISIBLE axis, in axis order.
 *
 * Term axes keep `optionsForAxis`' three-way rule (visible + used -> offered; hidden -> never;
 * undeclared + used -> appended, raw); a year axis derives its options from the records,
 * newest first. A group with no option is still returned — the rail skips it, which is the
 * presence rule applied to a whole axis (a subject with no records shows no groups).
 */
export function buildFilterTaxonomy(
  axes: readonly FilterAxisRow[],
  terms: readonly TaxonomyTermRow[],
  records: readonly Filterable[],
  locale: Locale,
  fallback: CatalogFallback,
): FilterTaxonomy {
  const groups: FilterGroup[] = axes
    .filter(axis => axis.visible)
    .map(axis => {
      const present = records.flatMap(record => record.filters[axis.key] ?? []);
      const options = isTermKind(axis.kind)
        ? optionsForAxis(
            terms.filter(term => term.axis === axis.key),
            present,
            locale,
          ).map(option => ({
            value: option.value,
            label: option.label ?? fallback(axis.key, option.value),
          }))
        : yearOptions(present).map(value => ({ value, label: value }));
      return { key: axis.key, label: filterAxisLabel(axis, locale), kind: axis.kind, options };
    });

  return { axes: axes.map(({ key, kind }) => ({ key, kind })), groups };
}

/**
 * A record's axis rows for its facts table: one per VISIBLE axis it holds a value on, in axis
 * order, each value labelled term -> catalog -> raw. A hidden term still labels its value —
 * hiding takes an option off the rail, not a word off a record. A year is left as digits;
 * the component shapes it with `num()`.
 */
export function resolveFilterFacts(
  filters: RecordFilters,
  axes: readonly FilterAxisRow[],
  terms: readonly TaxonomyTermRow[],
  locale: Locale,
  fallback: CatalogFallback,
): FilterFact[] {
  return axes.flatMap(axis => {
    const values = filters[axis.key] ?? [];
    if (!axis.visible || values.length === 0) return [];
    const labelled = isTermKind(axis.kind)
      ? values.map(value => {
          const term = terms.find(item => item.axis === axis.key && item.value === value);
          const label = term ? termLabel(term, locale).trim() : '';
          return label !== '' ? label : fallback(axis.key, value);
        })
      : values;
    return [
      { key: axis.key, label: filterAxisLabel(axis, locale), kind: axis.kind, values: labelled },
    ];
  });
}

/* ── The archive's order ───────────────────────────────────────────────────────── */

/**
 * NEWEST YEAR FIRST, then the dashboard's drag order — what the repository's
 * `ORDER BY year DESC, sort_order` did while the year was a column. "The year" is the first
 * `year`-kind axis in axis order; a record with no value on it sorts after every dated one.
 * Stable, so records that tie keep the repository's `sort_order, id` order.
 */
export function sortByYearAxis<T extends Filterable & { sortOrder: number }>(
  records: readonly T[],
  axes: readonly FilterAxisSpec[],
): T[] {
  const key = axes.find(axis => axis.kind === 'year')?.key;
  const year = (record: T) => {
    const value = key === undefined ? undefined : record.filters[key]?.[0];
    return value === undefined || !/^\d+$/.test(value) ? -Infinity : Number(value);
  };
  return [...records].sort((a, b) => {
    const byYear = year(b) - year(a);
    if (byYear !== 0 && !Number.isNaN(byYear)) return byYear;
    return a.sortOrder - b.sortOrder;
  });
}
