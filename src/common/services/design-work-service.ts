// src/common/services/design-work-service.ts
/**
 * RING 3 — design works. See `./project-service` for the caching and locale reasoning
 * every service in this ring follows.
 */
import 'server-only';
import { cacheLife, cacheTag } from 'next/cache';
import {
  toLocaleDesignWork,
  type DesignWork,
  type DesignWorkSummary,
} from '@/common/schemas/design-work';
import { resolveCredits, withoutCredits } from '@/common/schemas/credit';
import type {
  DesignWorkCreate,
  DesignWorkRow,
  DesignWorkUpdate,
} from '@/common/schemas/design-work';
import type { Locale } from '@/common/schemas/locale';
import type { FilterTaxonomy } from '@/common/schemas/filter-axis';
import { buildFilterTaxonomy, resolveFilterFacts, sortByYearAxis } from '@/common/utils/filters';
import { planReorder } from '@/common/utils/reorder';
import * as designWorkRepo from './design-work-repository';
import * as axisRepo from './filter-axis-repository';
import { getPublicTerms } from './taxonomy-service';
import { catalogFallback, getPublicAxes } from './filter-axis-service';
import { getPublicFactLabels } from './fact-label-service';
import { UNSIZED_CACHE_LIFE, allSized, withCoverSizes, withImageSizes } from './image-sizes';
import { CACHE_TAGS, designWorkTag } from './cache-tags';

/** Newest year first, then `sort_order` — the year is in `filters`. See `project-service`. */
async function listOrdered(): Promise<DesignWorkRow[]> {
  const [rows, axes] = await Promise.all([designWorkRepo.list(), axisRepo.listBySubject('design')]);
  return sortByYearAxis(rows, axes);
}

/** Summaries: no card renders the fact rows. See `listProjects`. */
export async function listDesignWorks(locale: Locale): Promise<DesignWorkSummary[]> {
  'use cache';
  cacheTag(CACHE_TAGS.designWorks);

  const rows = await listOrdered();
  // The grid shows covers only, so only covers are measured — see `./image-sizes`.
  const works = await withCoverSizes(
    rows.map(row => withoutCredits(toLocaleDesignWork(row, locale))),
  );
  // ~~`cacheLife('max')`~~ chosen AFTER sizing (prompt 40) — see `allSized`.
  if (allSized(works.map(record => record.cover))) cacheLife('max');
  else cacheLife(UNSIZED_CACHE_LIFE);
  return works;
}

/**
 * Tagged `fact-labels` and `taxonomy-terms` too, because it resolves the fact rows and the
 * axis rows of the facts table — see `getProject`.
 */
export async function getDesignWork(slug: string, locale: Locale): Promise<DesignWork | null> {
  'use cache';
  cacheTag(CACHE_TAGS.designWorks, designWorkTag(slug), CACHE_TAGS.factLabels, CACHE_TAGS.taxonomy);

  const row = await designWorkRepo.bySlug(slug);
  if (!row) {
    cacheLife('max');
    return null;
  }

  const work = toLocaleDesignWork(row, locale);
  const [labels, axes, terms] = await Promise.all([
    work.credits.length > 0 ? getPublicFactLabels() : [],
    getPublicAxes('design'),
    getPublicTerms('design'),
  ]);
  const sized = await withImageSizes({
    ...work,
    credits: resolveCredits(work.credits, labels, locale),
    filterFacts: resolveFilterFacts(
      work.filters,
      axes,
      terms,
      locale,
      catalogFallback('design', locale),
    ),
  });
  // ~~`cacheLife('max')`~~ chosen AFTER sizing (prompt 40) — see `allSized`.
  if (allSized([sized.cover, ...sized.gallery])) cacheLife('max');
  else cacheLife(UNSIZED_CACHE_LIFE);
  return sized;
}

/**
 * The design index's filter taxonomy: one rail group per visible axis (prompt 24) — category,
 * status and year as seeded, where until then the rail filtered on the category alone
 * (`legacy/js/ui/panel.js:215`). Same composition, same two tags and the same presence rule
 * as `getProjectFilters`, whose header carries the reasoning: a group nothing uses offers no
 * option and the rail skips it.
 *
 * The COUNTS are not here: the screen already holds every row for the grid it renders.
 */
export async function getDesignWorkFilters(locale: Locale): Promise<FilterTaxonomy> {
  'use cache';
  cacheLife('max');
  cacheTag(CACHE_TAGS.designWorks, CACHE_TAGS.taxonomy);

  const [rows, axes, terms] = await Promise.all([
    designWorkRepo.list(),
    getPublicAxes('design'),
    getPublicTerms('design'),
  ]);
  return buildFilterTaxonomy(axes, terms, rows, locale, catalogFallback('design', locale));
}

/* ═════════════════════════════════════════════════════════════════════════════════ *
 *  THE DASHBOARD HALF (prompt 7) — bilingual, uncached. See `./project-service` for  *
 *  why: an editor shown the value they just replaced cannot tell a stale cache from  *
 *  a failed save.                                                                    *
 * ═════════════════════════════════════════════════════════════════════════════════ */

export async function listDesignWorkRows(): Promise<DesignWorkRow[]> {
  return listOrdered();
}

export async function getDesignWorkRow(slug: string): Promise<DesignWorkRow | null> {
  return designWorkRepo.bySlug(slug);
}

/** Scans the (nine-row) list rather than adding a `byId` query — see `getProjectRowById`. */
export async function getDesignWorkRowById(id: number): Promise<DesignWorkRow | null> {
  return (await designWorkRepo.list()).find(row => row.id === id) ?? null;
}

/** A new design work is placed FIRST, same reasoning as `createProject`. */
export async function createDesignWork(
  input: Omit<DesignWorkCreate, 'sortOrder'>,
): Promise<DesignWorkRow> {
  const rows = await designWorkRepo.list();
  const leading = rows.length === 0 ? 0 : Math.min(...rows.map(row => row.sortOrder)) - 1;
  return designWorkRepo.create({ ...input, sortOrder: leading });
}

export async function updateDesignWork(
  id: number,
  input: DesignWorkUpdate,
): Promise<DesignWorkRow | null> {
  return designWorkRepo.update(id, input);
}

export async function deleteDesignWork(id: number): Promise<boolean> {
  return designWorkRepo.remove(id);
}

/**
 * Same anchor-and-renumber algorithm as `moveProject` — see that function for why the action
 * sends the record it now FOLLOWS rather than an index or a whole ordering, and
 * `common/utils/reorder.ts` for the arithmetic itself.
 *
 * `null` when nothing happened: an unknown id, an anchor that has since been deleted, or a
 * drop back where the design work already was.
 */
export async function moveDesignWork(
  id: number,
  afterId: number | null,
): Promise<{ moved: DesignWorkRow; changed: DesignWorkRow[] } | null> {
  const rows = await listOrdered();
  const plan = planReorder(rows, id, afterId);
  if (!plan) return null;

  await Promise.all(
    plan.writes.map(write => designWorkRepo.update(write.row.id, { sortOrder: write.sortOrder })),
  );

  return { moved: plan.moved, changed: plan.writes.map(write => write.row) };
}
