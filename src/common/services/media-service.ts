// src/common/services/media-service.ts
/**
 * RING 3 — press, awards, lectures and exhibitions. See `./project-service` for the
 * caching and locale reasoning every service in this ring follows.
 */
import 'server-only';
import { cacheLife, cacheTag } from 'next/cache';
import { toLocaleMedia, type Media, type MediaSummary } from '@/common/schemas/media';
import { resolveCredits, withoutCredits } from '@/common/schemas/credit';
import type { MediaCreate, MediaRow, MediaUpdate } from '@/common/schemas/media';
import type { Locale } from '@/common/schemas/locale';
import type { FilterTaxonomy } from '@/common/schemas/filter-axis';
import { buildFilterTaxonomy, resolveFilterFacts, sortByYearAxis } from '@/common/utils/filters';
import { planReorder } from '@/common/utils/reorder';
import * as mediaRepo from './media-repository';
import * as axisRepo from './filter-axis-repository';
import { getPublicTerms } from './taxonomy-service';
import { catalogFallback, getPublicAxes } from './filter-axis-service';
import { getPublicFactLabels } from './fact-label-service';
import { UNSIZED_CACHE_LIFE, allSized, withCoverSizes, withImageSizes } from './image-sizes';
import { CACHE_TAGS, mediaTag, projectTag } from './cache-tags';

/** Newest year first, then `sort_order` — the year is in `filters`. See `project-service`. */
async function ordered(rows: readonly MediaRow[]): Promise<MediaRow[]> {
  return sortByYearAxis(rows, await axisRepo.listBySubject('media'));
}

/** Summaries: no card renders the fact rows. See `listProjects`. */
export async function listMedia(locale: Locale): Promise<MediaSummary[]> {
  'use cache';
  cacheTag(CACHE_TAGS.media);

  const rows = await ordered(await mediaRepo.list());
  // The grid shows covers only, so only covers are measured — see `./image-sizes`.
  const entries = await withCoverSizes(rows.map(row => withoutCredits(toLocaleMedia(row, locale))));
  // ~~`cacheLife('max')`~~ chosen AFTER sizing (prompt 40) — see `allSized`.
  if (allSized(entries.map(record => record.cover))) cacheLife('max');
  else cacheLife(UNSIZED_CACHE_LIFE);
  return entries;
}

/**
 * Tagged `fact-labels` and `taxonomy-terms` too, because it resolves the fact rows and the
 * axis rows of the facts table — see `getProject`.
 */
export async function getMediaEntry(slug: string, locale: Locale): Promise<Media | null> {
  'use cache';
  cacheTag(CACHE_TAGS.media, mediaTag(slug), CACHE_TAGS.factLabels, CACHE_TAGS.taxonomy);

  const row = await mediaRepo.bySlug(slug);
  if (!row) {
    cacheLife('max');
    return null;
  }

  const entry = toLocaleMedia(row, locale);
  const [labels, axes, terms] = await Promise.all([
    entry.credits.length > 0 ? getPublicFactLabels() : [],
    getPublicAxes('media'),
    getPublicTerms('media'),
  ]);
  const sized = await withImageSizes({
    ...entry,
    credits: resolveCredits(entry.credits, labels, locale),
    filterFacts: resolveFilterFacts(
      entry.filters,
      axes,
      terms,
      locale,
      catalogFallback('media', locale),
    ),
  });
  // ~~`cacheLife('max')`~~ chosen AFTER sizing (prompt 40) — see `allSized`.
  if (allSized([sized.cover, ...sized.gallery])) cacheLife('max');
  else cacheLife(UNSIZED_CACHE_LIFE);
  return sized;
}

/**
 * The press attached to one project, for its detail page.
 *
 * Tagged `media` and `project:<slug>`: the list changes when a media entry is edited, and
 * it also stops being reachable when that project is deleted. Both purges must drop it, so
 * both tags are set.
 */
export async function listMediaForProject(
  projectSlug: string,
  locale: Locale,
): Promise<MediaSummary[]> {
  'use cache';
  cacheLife('max');
  cacheTag(CACHE_TAGS.media, projectTag(projectSlug));

  const rows = await ordered(await mediaRepo.byProjectSlug(projectSlug));
  return rows.map(row => withoutCredits(toLocaleMedia(row, locale)));
}

/**
 * The media index's filter taxonomy: one rail group per visible axis (prompt 24) — the kind
 * (`type`) and the year as seeded, where until then the rail filtered on the kind alone
 * (`legacy/js/ui/panel.js:279`). Same composition and the same two tags as
 * `getProjectFilters` — see that function's header. Counts stay on the screen.
 *
 * The axis KEY stays `type`, the URL parameter it always was, while its label is "Kind" and
 * its catalog fallback group is `kind.*` — `filter-axis-service.ts`'s `CATALOG_GROUP` maps it.
 */
export async function getMediaFilters(locale: Locale): Promise<FilterTaxonomy> {
  'use cache';
  cacheLife('max');
  cacheTag(CACHE_TAGS.media, CACHE_TAGS.taxonomy);

  const [rows, axes, terms] = await Promise.all([
    mediaRepo.list(),
    getPublicAxes('media'),
    getPublicTerms('media'),
  ]);
  return buildFilterTaxonomy(axes, terms, rows, locale, catalogFallback('media', locale));
}

/* ═════════════════════════════════════════════════════════════════════════════════ *
 *  THE DASHBOARD HALF (prompt 7) — bilingual, uncached. See `./project-service` for  *
 *  why.                                                                              *
 * ═════════════════════════════════════════════════════════════════════════════════ */

export async function listMediaRows(): Promise<MediaRow[]> {
  return ordered(await mediaRepo.list());
}

export async function getMediaRow(slug: string): Promise<MediaRow | null> {
  return mediaRepo.bySlug(slug);
}

export async function getMediaRowById(id: number): Promise<MediaRow | null> {
  return (await mediaRepo.list()).find(row => row.id === id) ?? null;
}

export async function createMediaEntry(input: Omit<MediaCreate, 'sortOrder'>): Promise<MediaRow> {
  const rows = await mediaRepo.list();
  const leading = rows.length === 0 ? 0 : Math.min(...rows.map(row => row.sortOrder)) - 1;
  return mediaRepo.create({ ...input, sortOrder: leading });
}

export async function updateMediaEntry(id: number, input: MediaUpdate): Promise<MediaRow | null> {
  return mediaRepo.update(id, input);
}

export async function deleteMediaEntry(id: number): Promise<boolean> {
  return mediaRepo.remove(id);
}

/**
 * Same anchor-and-renumber algorithm as `moveProject` — see that function for why the action
 * sends the record it now FOLLOWS rather than an index or a whole ordering, and
 * `common/utils/reorder.ts` for the arithmetic itself.
 *
 * `null` when nothing happened: an unknown id, an anchor that has since been deleted, or a
 * drop back where the media entry already was.
 */
export async function moveMediaEntry(
  id: number,
  afterId: number | null,
): Promise<{ moved: MediaRow; changed: MediaRow[] } | null> {
  const rows = await ordered(await mediaRepo.list());
  const plan = planReorder(rows, id, afterId);
  if (!plan) return null;

  await Promise.all(
    plan.writes.map(write => mediaRepo.update(write.row.id, { sortOrder: write.sortOrder })),
  );

  return { moved: plan.moved, changed: plan.writes.map(write => write.row) };
}
