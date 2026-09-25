// src/common/services/filter-axis-service.ts
/**
 * RING 3 — the filter AXES of each subject (prompt 24): the cached public read every index,
 * rail and facts table composes, and the uncached dashboard half the axis editor writes
 * through.
 *
 * ─── CACHING ──────────────────────────────────────────────────────────────────────
 * `getPublicAxes` is `'use cache'` + `cacheLife('max')` + `cacheTag(CACHE_TAGS.taxonomy)` —
 * the TAXONOMY tag, not a new one: an axis is the container of a subject's terms, every axis
 * write purges that tag and the subject's collection tag together (prompt 9's two-tag rule,
 * `taxonomySubjectTag`), and every read that composes axes already spells both out. A third
 * tag would be one more name for the same purge to forget.
 *
 * A CALLER THAT CACHES THE COMPOSITION MUST TAG `taxonomy-terms` ITSELF — nesting does not
 * lift a tag onto the caller (the `getPublicTerms` lesson).
 */
import 'server-only';
import { cacheLife, cacheTag } from 'next/cache';
import { getIntl, type TermGroup } from '@/common/i18n';
import type { Locale } from '@/common/schemas/locale';
import type { FilterAxisKind, FilterAxisRow } from '@/common/schemas/filter-axis';
import type { TaxonomySubject } from '@/common/schemas/taxonomy';
import type { CatalogFallback } from '@/common/utils/filters';
import { planReorder } from '@/common/utils/reorder';
import * as axisRepo from './filter-axis-repository';
import { listRecordFilters } from './taxonomy-service';
import { CACHE_TAGS } from './cache-tags';

/** One subject's axes, hidden ones included, in axis order — the flag travels with the row. */
export async function getPublicAxes(subject: TaxonomySubject): Promise<FilterAxisRow[]> {
  'use cache';
  cacheLife('max');
  cacheTag(CACHE_TAGS.taxonomy);

  return axisRepo.listBySubject(subject);
}

/**
 * The message catalog's group for each SEEDED axis — the second step of a value's label
 * (term -> catalog -> raw). The catalog's group names predate the axes and are never renamed
 * (AGENTS.md), so design's `category` reads `cat.*` and media's `type` reads `kind.*`. An axis
 * the owner adds has no group, and its values fall straight through to themselves: a value
 * with no term on a new axis shows as it is stored, never as a catalog key.
 */
const CATALOG_GROUP: Record<TaxonomySubject, Readonly<Record<string, TermGroup>>> = {
  project: { type: 'type', status: 'status', scale: 'scale' },
  design: { category: 'cat', status: 'status' },
  media: { type: 'kind' },
};

export function catalogFallback(subject: TaxonomySubject, locale: Locale): CatalogFallback {
  const { term } = getIntl(locale);
  return (key, value) => {
    const group = CATALOG_GROUP[subject][key];
    return group ? term(group, value) : value;
  };
}

/* ═════════════════════════════════════════════════════════════════════════════════ *
 *  THE DASHBOARD HALF — uncached, for the reason every service here gives: an editor  *
 *  shown the label they just replaced cannot tell a stale cache from a failed save.   *
 * ═════════════════════════════════════════════════════════════════════════════════ */

/** Every axis of one subject, hidden ones included. The editor edits what is there. */
export async function listFilterAxisRows(subject: TaxonomySubject): Promise<FilterAxisRow[]> {
  return axisRepo.listBySubject(subject);
}

/** How many records carry at least one value on each axis key: `usage.region === 3`. */
export type FilterAxisUsage = Record<string, number>;

/**
 * The count beside every axis in the editor, and the number an in-use delete refuses with.
 * Counted from the records' `filters`, so a key no axis declares any more is counted too.
 */
export async function getFilterAxisUsage(subject: TaxonomySubject): Promise<FilterAxisUsage> {
  const usage: FilterAxisUsage = {};
  for (const filters of await listRecordFilters(subject)) {
    for (const [key, values] of Object.entries(filters)) {
      if (values.length > 0) usage[key] = (usage[key] ?? 0) + 1;
    }
  }
  return usage;
}

export type FilterAxisCreateOutcome =
  { status: 'created'; axis: FilterAxisRow } | { status: 'duplicate'; axis: FilterAxisRow };

/**
 * Add an axis, placed LAST — the reason `createTaxonomyTerm` gives: an authored order a reader
 * has learned is not displaced by a new arrival. The duplicate key is checked here so the
 * editor gets a field message; the unique index is the backstop.
 */
export async function createFilterAxis(input: {
  subject: TaxonomySubject;
  key: string;
  labelEn: string;
  labelFa: string;
  kind: FilterAxisKind;
  required: boolean;
}): Promise<FilterAxisCreateOutcome> {
  const existing = await axisRepo.listBySubject(input.subject);
  const collision = existing.find(axis => axis.key === input.key);
  if (collision) return { status: 'duplicate', axis: collision };

  const last = existing.length === 0 ? -1 : Math.max(...existing.map(axis => axis.sortOrder));
  const axis = await axisRepo.create({ ...input, sortOrder: last + 1, visible: true });
  return { status: 'created', axis };
}

/**
 * Change what an axis SAYS and whether it is required — never its key or kind (D2). `null`
 * when the id is gone.
 */
export async function updateFilterAxis(
  id: number,
  input: { labelEn: string; labelFa: string; required: boolean },
): Promise<FilterAxisRow | null> {
  return axisRepo.update(id, input);
}

/** Take an axis off the rail, the forms and the facts tables, or put it back. */
export async function setFilterAxisVisible(
  id: number,
  visible: boolean,
): Promise<FilterAxisRow | null> {
  return axisRepo.update(id, { visible });
}

export type FilterAxisDeleteOutcome =
  | { status: 'deleted'; axis: FilterAxisRow }
  | { status: 'missing' }
  | { status: 'in-use'; count: number };

/**
 * Delete an axis, unless a record carries a value on it — then refuse with the count and let
 * the editor point at the visible toggle, exactly as a term delete does. There is no foreign
 * key from `filters` to this table, so the database would accept the delete and leave the
 * values orphaned: still stored, filterable by nobody, and invisible in every editor.
 *
 * The axis's terms go with it (`removeWithTerms`). The deleted row is returned so the action
 * can purge the subject it belonged to.
 */
export async function deleteFilterAxis(id: number): Promise<FilterAxisDeleteOutcome> {
  const axis = await axisRepo.byId(id);
  const subject = axis ? subjectOf(axis) : null;
  if (!axis || !subject) return { status: 'missing' };

  const count = (await getFilterAxisUsage(subject))[axis.key] ?? 0;
  if (count > 0) return { status: 'in-use', count };

  return (await axisRepo.removeWithTerms(axis))
    ? { status: 'deleted', axis }
    : { status: 'missing' };
}

/**
 * Move one axis within its subject — `{ id, afterId }`, `planReorder`'s arithmetic, like every
 * other list here. The anchor is looked up among the subject's axes only. `null` when nothing
 * moved.
 */
export async function moveFilterAxis(
  id: number,
  afterId: number | null,
): Promise<{ moved: FilterAxisRow; subject: TaxonomySubject } | null> {
  const axis = await axisRepo.byId(id);
  const subject = axis ? subjectOf(axis) : null;
  if (!subject) return null;

  const plan = planReorder(await axisRepo.listBySubject(subject), id, afterId);
  if (!plan) return null;

  await Promise.all(
    plan.writes.map(write => axisRepo.update(write.row.id, { sortOrder: write.sortOrder })),
  );
  return { moved: plan.moved, subject };
}

/** The row's subject as the union, or `null` for one this app has no table for. */
export function subjectOf(axis: Pick<FilterAxisRow, 'subject'>): TaxonomySubject | null {
  return axis.subject === 'project' || axis.subject === 'design' || axis.subject === 'media'
    ? axis.subject
    : null;
}
