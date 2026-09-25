// src/modules/dashboard/lib/project-list.ts
/**
 * Search and the axis filters for the dashboard's project list. Pure functions over rows —
 * no React, no router, no database — so the whole thing is unit-testable in milliseconds.
 *
 * ─── WHY THIS IS NOT `common/utils/filters.ts` ────────────────────────────────────
 * The public rails and this list filter the same records on the same axes, and they are
 * genuinely different functions rather than a missed opportunity to share:
 *
 *  - The public rail filters a summary — one locale, already collapsed. This filters a
 *    `ProjectRow`, bilingual, because the dashboard has to find a record by its PERSIAN
 *    title as readily as its English one.
 *  - The public rail counts options excluding their own axis. A dashboard list wants the
 *    plain count of what is on screen.
 *  - There is no free-text search on the public site at all.
 *
 * What they DO share is the axis match itself — `multi` with `includes`, `single` and `year`
 * with equality — and that is reused from `common/utils/filters` (`matchesFilters`) rather
 * than written twice.
 *
 * ─── AXIS-DRIVEN SINCE PROMPT 24 ──────────────────────────────────────────────────
 * It was `PROJECT_FILTER_KEYS = ['type', 'status', 'scale', 'year']` over four columns. The
 * axes are rows now and the values are in `filters`, so every function takes the subject's
 * axes, and a filter the owner adds is a select on this list as soon as it exists.
 */
import type { ProjectRow } from '@/common/schemas/project';
import type { FilterAxisSpec } from '@/common/schemas/filter-axis';
import { matchesFilters, type FilterSelection } from '@/common/utils/filters';

export interface ProjectListQuery {
  /** Free text, matched against slug and both locales' titles. */
  search: string;
  /** One selected value per axis key, in axis order; absent = any. */
  filters: FilterSelection;
}

/** What the URL carries. Next hands a repeated parameter as an array; only the first counts. */
export type RawSearchParams = Record<string, string | string[] | undefined>;

const first = (value: string | string[] | undefined): string | null => {
  const raw = Array.isArray(value) ? value[0] : value;
  const trimmed = raw?.trim();
  return trimmed ? trimmed : null;
};

/**
 * Read a query out of search parameters — `q`, then one parameter per axis KEY.
 *
 * Nothing is validated against the taxonomy here, deliberately. A filter value that matches
 * no row yields an empty list, which is the honest answer and is visibly a filter problem;
 * silently dropping an unrecognized value would show the FULL list and look like the filter
 * was ignored.
 */
export function parseProjectListQuery(
  params: RawSearchParams,
  axes: readonly FilterAxisSpec[],
): ProjectListQuery {
  const filters: FilterSelection = {};
  for (const axis of axes) {
    const value = first(params[axis.key]);
    if (value !== null) filters[axis.key] = value;
  }
  return { search: first(params.q) ?? '', filters };
}

/**
 * Case-insensitive substring match across the slug and BOTH titles.
 *
 * Not `localeCompare`-based and not fuzzy: an editor searching this list already knows what
 * they are looking for and typed part of its name. What matters is that the Persian title is
 * searched too — `toLowerCase()` is a no-op on Persian text, which is correct, since the
 * script has no case.
 */
function matchesSearch(row: ProjectRow, search: string): boolean {
  if (search === '') return true;
  const needle = search.toLowerCase();
  return (
    row.slug.toLowerCase().includes(needle) ||
    row.titleEn.toLowerCase().includes(needle) ||
    row.titleFa.includes(search)
  );
}

export function matchesProjectFilters(
  row: ProjectRow,
  query: ProjectListQuery,
  axes: readonly FilterAxisSpec[],
): boolean {
  // `includes` on a multi axis, not `===` — see `common/utils/filters`.
  return matchesFilters(row, query.filters, axes) && matchesSearch(row, query.search);
}

export function filterProjectRows(
  rows: readonly ProjectRow[],
  query: ProjectListQuery,
  axes: readonly FilterAxisSpec[],
): ProjectRow[] {
  return rows.filter(row => matchesProjectFilters(row, query, axes));
}

export function hasAnyProjectFilter(query: ProjectListQuery): boolean {
  return query.search !== '' || Object.keys(query.filters).length > 0;
}

/**
 * The option list per axis, DERIVED from the rows that exist rather than hardcoded — the rule
 * `getProjectFilters` follows on the public side: a hardcoded list offers a filter matching
 * nothing, and hides a record the first time somebody introduces a value nobody listed.
 *
 * Sorted the way a person scans a dropdown: a year newest-first, everything else
 * alphabetically.
 */
export function projectListFacets(
  rows: readonly ProjectRow[],
  axes: readonly FilterAxisSpec[],
): Record<string, string[]> {
  const facets: Record<string, string[]> = {};
  for (const axis of axes) {
    const values = [...new Set(rows.flatMap(row => row.filters[axis.key] ?? []))];
    facets[axis.key] =
      axis.kind === 'year' ? values.sort((a, b) => Number(b) - Number(a)) : values.sort();
  }
  return facets;
}

/**
 * Build a list URL from a query plus a sort, dropping every empty parameter.
 *
 * Dropping them matters more than it looks: a URL carrying `?q=&type=` is a different string
 * from the bare path, so the "no filters" state would have two spellings — and the two would
 * cache separately, read differently in a bookmark, and make `hasAnyProjectFilter` disagree
 * with what the address bar shows. Filters are written in the query's order, which is axis
 * order (`parseProjectListQuery` builds it that way).
 */
export function projectListHref(
  base: string,
  query: ProjectListQuery,
  sort?: { key: string | null; direction: 'asc' | 'desc' },
): string {
  const params = new URLSearchParams();
  if (query.search !== '') params.set('q', query.search);
  for (const [key, value] of Object.entries(query.filters)) params.set(key, value);
  if (sort?.key) {
    params.set('sort', sort.key);
    // `asc` is the default, so it is never written — one fewer parameter in every link, and
    // one fewer way to spell the same view.
    if (sort.direction === 'desc') params.set('dir', 'desc');
  }
  const search = params.toString();
  return search === '' ? base : `${base}?${search}`;
}
