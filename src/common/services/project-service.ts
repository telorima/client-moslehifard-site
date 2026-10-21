// src/common/services/project-service.ts
/**
 * RING 3 — what a page calls to read projects.
 *
 * Imports its repository and — since prompt 9 — `taxonomy-service`, for the filter rail's
 * option list. It never touches `db`, never builds a query, and never parses a row:
 * skipping ring 2 is exactly how an unvalidated row reaches a component.
 *
 * ─── CACHING ──────────────────────────────────────────────────────────────────────
 * Every read here is a Cache Components function: `'use cache'` + `cacheLife` + `cacheTag`.
 *
 * `cacheLife('max')` — no timer. This is studio content: it changes when an editor saves
 * in the dashboard and at no other moment, and every dashboard write purges its tags
 * explicitly (prompt 6). A shorter profile would re-run the query on a schedule to
 * discover, almost always, that nothing had changed — while STILL needing the purge for
 * the case that matters, because a five-minute-stale project page after a save is a bug
 * regardless of the profile. See AGENTS.md.
 *
 * ONE EXCEPTION (prompt 40): a read that measures photographs (`withImageSizes`) takes the
 * short `UNSIZED_CACHE_LIFE` instead while any file it asked about could not be read — the
 * Docker build prerenders against an empty upload directory, and `'max'` kept that
 * "size unknown" until the next save. Once every file measures, the entry is `'max'` again.
 * `./image-sizes` has the reasoning.
 *
 * The tags come from `./cache-tags`, never as literals — a purge under a string that was
 * never set is a no-op, and a no-op purge is invisible.
 *
 * Since prompt 18 the two public reads also measure their photographs (`./image-sizes`),
 * INSIDE the cached function: each file's header is read once per cache entry, and again
 * only when a dashboard save purges the tag. The design and media services do the same.
 *
 * ─── LOCALE ───────────────────────────────────────────────────────────────────────
 * `locale` is a cache-key argument, so `en` and `fa` are cached separately. That is the
 * point of collapsing the bilingual row HERE rather than in a component: a page receives
 * exactly the strings it renders, and the other locale's copy is never serialized into the
 * RSC payload.
 */
import 'server-only';
import { cacheLife, cacheTag } from 'next/cache';
import {
  toLocaleProject,
  type Project,
  type ProjectCreate,
  type ProjectRow,
  type ProjectSummary,
  type ProjectUpdate,
} from '@/common/schemas/project';
import { resolveCredits, withoutCredits } from '@/common/schemas/credit';
import type { Locale } from '@/common/schemas/locale';
import type { FilterTaxonomy } from '@/common/schemas/filter-axis';
import { buildFilterTaxonomy, resolveFilterFacts, sortByYearAxis } from '@/common/utils/filters';
import { planReorder } from '@/common/utils/reorder';
import * as projectRepo from './project-repository';
import * as axisRepo from './filter-axis-repository';
import { getPublicTerms } from './taxonomy-service';
import { catalogFallback, getPublicAxes } from './filter-axis-service';
import { getPublicFactLabels } from './fact-label-service';
import { UNSIZED_CACHE_LIFE, allSized, withCoverSizes, withImageSizes } from './image-sizes';
import { CACHE_TAGS, projectTag } from './cache-tags';

/**
 * The archive in its displayed order: newest YEAR first, then `sort_order` within a year.
 *
 * The year is a value in `filters` since prompt 24, under the subject's year axis, so the
 * order is computed here (`sortByYearAxis`) rather than by the query — for the public lists,
 * the dashboard list and `moveProject` alike, which is what keeps the three in agreement. The
 * axes are read uncached: this runs inside cached reads and uncached dashboard reads alike,
 * and every axis write purges `projects` anyway (the two-tag rule).
 */
async function listOrdered(): Promise<ProjectRow[]> {
  const [rows, axes] = await Promise.all([projectRepo.list(), axisRepo.listBySubject('project')]);
  return sortByYearAxis(rows, axes);
}

/**
 * The whole archive, newest year first and by `sort_order` within a year. A SUMMARY per
 * project: no card renders the fact rows, so they are left off rather than resolved — see
 * `withoutCredits`.
 */
export async function listProjects(locale: Locale): Promise<ProjectSummary[]> {
  'use cache';
  cacheTag(CACHE_TAGS.projects);

  const rows = await listOrdered();
  // The grid shows covers only, so only covers are measured — see `./image-sizes`.
  const projects = await withCoverSizes(
    rows.map(row => withoutCredits(toLocaleProject(row, locale))),
  );
  // ~~`cacheLife('max')`~~ chosen AFTER sizing: a cover whose file could not be read must not
  // be cached forever (prompt 40) — see `allSized`.
  if (allSized(projects.map(project => project.cover))) cacheLife('max');
  else cacheLife(UNSIZED_CACHE_LIFE);
  return projects;
}

/**
 * `null`, not a throw, for a slug that does not exist. The route turns that into
 * `notFound()`; a service that threw would make the 404 path an exception path.
 *
 * Tagged with BOTH the collection and the instance: editing this project purges
 * `project:<slug>`, and deleting any project purges `projects`, which correctly drops a
 * detail page whose record no longer exists.
 *
 * AND WITH `fact-labels` (prompt 21): the facts table's extra rows carry their label text
 * from `fact_labels`, read here through `getPublicFactLabels`. That read's own tag is not
 * lifted onto this entry, so it is spelled out — without it a renamed label would keep its
 * old text on this page until the project itself was next saved.
 *
 * AND WITH `taxonomy-terms` (prompt 24): the facts table's AXIS rows — "Type: Residential" —
 * are resolved here, next to the credits, from `getPublicAxes` and `getPublicTerms`: the axis
 * label in this locale, each value labelled term -> catalog -> raw (`resolveFilterFacts`).
 * Neither inner read's tag is lifted, so it is spelled out too.
 */
export async function getProject(slug: string, locale: Locale): Promise<Project | null> {
  'use cache';
  cacheTag(CACHE_TAGS.projects, projectTag(slug), CACHE_TAGS.factLabels, CACHE_TAGS.taxonomy);

  const row = await projectRepo.bySlug(slug);
  if (!row) {
    cacheLife('max');
    return null;
  }

  const project = toLocaleProject(row, locale);
  const [labels, axes, terms] = await Promise.all([
    project.credits.length > 0 ? getPublicFactLabels() : [],
    getPublicAxes('project'),
    getPublicTerms('project'),
  ]);
  const sized = await withImageSizes({
    ...project,
    credits: resolveCredits(project.credits, labels, locale),
    filterFacts: resolveFilterFacts(
      project.filters,
      axes,
      terms,
      locale,
      catalogFallback('project', locale),
    ),
  });
  // ~~`cacheLife('max')`~~ chosen AFTER sizing (prompt 40) — see `allSized`.
  if (allSized([sized.cover, ...sized.gallery])) cacheLife('max');
  else cacheLife(UNSIZED_CACHE_LIFE);
  return sized;
}

/**
 * The filter taxonomy for the projects index: one rail group per VISIBLE axis, and every
 * axis's key and kind for reading the URL — the OPTIONS from `taxonomy_terms`, the counts and
 * the years from the rows.
 *
 * ─── IT USED TO BE FOUR FIXED GROUPS ──────────────────────────────────────────────
 * Until prompt 24 this returned `{ types, statuses, scales, years }` — the axes were columns.
 * They are rows of `filter_axes` now, so the rail has as many groups as the owner made, in
 * the order they chose, and a hidden axis has none (while its URL parameter still filters,
 * which is why `axes` lists it). What each group offers is unchanged:
 *
 *  - **A term axis** keeps `optionsForAxis`' three-way rule, from prompt 9: presence gates
 *    (an option nothing uses is not offered), `visible` vetoes, and a value no term declares
 *    is APPENDED, labelled from the catalog or as itself, so its records stay reachable.
 *  - **A year axis** is derived from the rows, newest first — the only order a year can have,
 *    and nothing about `2019` an editor could usefully edit. Year is NOT a term; it IS an
 *    axis, of kind `year`.
 *
 * Labels are resolved HERE, term -> catalog -> raw, so the rail renders strings.
 *
 * ─── BOTH TAGS, AND WHY BOTH ARE SPELLED OUT HERE ─────────────────────────────────
 * This entry is a composition of three tables, purged by two tags. `getPublicTerms` and
 * `getPublicAxes` carry `taxonomy-terms` on their OWN entries; nesting does not lift that tag
 * onto this one, so a term or axis write would refresh the inner reads and leave this rail
 * exactly as stale as before. Every taxonomy write therefore purges the pair — see
 * `cache-tags.ts`'s `taxonomySubjectTag`.
 */
export async function getProjectFilters(locale: Locale): Promise<FilterTaxonomy> {
  'use cache';
  cacheLife('max');
  cacheTag(CACHE_TAGS.projects, CACHE_TAGS.taxonomy);

  const [rows, axes, terms] = await Promise.all([
    projectRepo.list(),
    getPublicAxes('project'),
    getPublicTerms('project'),
  ]);
  return buildFilterTaxonomy(axes, terms, rows, locale, catalogFallback('project', locale));
}

/* ═════════════════════════════════════════════════════════════════════════════════ *
 *  THE DASHBOARD HALF (prompt 6)                                                     *
 *                                                                                     *
 *  Everything above this line is a cached, locale-collapsed READ for the public site. *
 *  Everything below is bilingual and UNCACHED, because the dashboard is a different    *
 *  kind of consumer with two requirements the public reads cannot satisfy.            *
 * ═════════════════════════════════════════════════════════════════════════════════ */

/**
 * THE FIRST REQUIREMENT: BOTH LOCALES AT ONCE.
 *
 * `toLocaleProject` collapses a row to one language, which is exactly right for a page and
 * exactly wrong for an editor. The dashboard edits `titleEn` and `titleFa` side by side in
 * one form — that is the whole reason the schema uses per-locale columns instead of a
 * translations table (AGENTS.md), and it is what makes translating a project one save
 * rather than two. So these return the raw `ProjectRow`.
 *
 * THE SECOND REQUIREMENT: NO CACHE, EVER.
 *
 * No `'use cache'`, no `cacheLife`, no `cacheTag` anywhere below. An editor who saves and
 * is then shown the value they just replaced has no way to tell a stale cache from a failed
 * save, and will save again. The public reads are cached with `cacheLife('max')` precisely
 * BECAUSE the writes below purge their tags explicitly; caching the editor's own view of
 * the same data would put a second copy behind the same purge and get the timing wrong.
 *
 * There is nothing to tag here for the same reason `contact-message-service.ts` tags
 * nothing: a cache that does not exist has nothing to purge.
 */
export async function listProjectRows(): Promise<ProjectRow[]> {
  return listOrdered();
}

/**
 * `null`, not a throw, for a slug that does not exist — the edit route turns that into
 * `notFound()`. Keyed by SLUG rather than id so the dashboard's edit URL is the same
 * identifier the public detail page uses, and so a person can read the address bar and
 * know which project they are editing.
 */
export async function getProjectRow(slug: string): Promise<ProjectRow | null> {
  return projectRepo.bySlug(slug);
}

/**
 * The same row, found by id.
 *
 * The write actions need this and the routes do not: an action is handed the record's id,
 * and before it updates or deletes it must know the CURRENT slug in order to purge that
 * record's instance tag. On a rename the old slug exists nowhere else by the time the write
 * has landed, and a detail page cached under it would stay cached forever at a URL that no
 * longer resolves.
 *
 * It scans the list rather than adding a `byId` query to the repository, and that is a
 * deliberate trade at this size: the archive is 76 rows already in memory for every other
 * read on the page, and one more indexed lookup is not worth a repository function that
 * exists solely for it. Revisit if the table ever grows past a few thousand rows.
 */
export async function getProjectRowById(id: number): Promise<ProjectRow | null> {
  return (await projectRepo.list()).find(row => row.id === id) ?? null;
}

/* ── Writes ────────────────────────────────────────────────────────────────────────
   Thin by design. The rules that make a write correct live on either side of this ring:
   the ACTION re-authorizes, re-validates against the exact write schema and purges the
   cache tags; the REPOSITORY encodes the JSON column and parses the row back. A service
   that grew its own copy of either would be a third place to keep in sync.

   No `updateTag` here, and that is deliberate rather than an oversight. Purging is the
   ACTION's job (`references/04-actions-and-mutations.md` §8): only the action knows
   whether the write is part of a larger operation, and only the action knows the OLD slug
   a rename has to purge alongside the new one. A service that purged on its own would
   also purge on every call made from a script or a future batch job, where there is no
   request to serve fresh.
   ──────────────────────────────────────────────────────────────────────────────────── */

/**
 * `sortOrder` is NOT part of the input, and that is the point: position is not a field an
 * editor types, it is the result of the reorder control below. A form that offered a
 * "sort order" number would let one save silently push another project out of place.
 *
 * A new project is placed FIRST. `sortOrder` is the legacy array position and the archive
 * is ordered reverse-chronologically (AGENTS.md), so the newest work belongs at the top of
 * its YEAR, in the dashboard list and on `/en/projects` alike (the lists are ordered by year
 * first; see `projectRepo.list`). It is done by taking one less than the
 * current minimum rather than by renumbering all 77 rows, which costs one extra read
 * instead of seventy-six extra writes; `moveProject` renumbers from zero the first time
 * anything is dragged, so the negative value is transient.
 */
export async function createProject(input: Omit<ProjectCreate, 'sortOrder'>): Promise<ProjectRow> {
  const rows = await projectRepo.list();
  const leading = rows.length === 0 ? 0 : Math.min(...rows.map(row => row.sortOrder)) - 1;
  return projectRepo.create({ ...input, sortOrder: leading });
}

/** `null` when the id no longer exists — a concurrent delete, not an error. */
export async function updateProject(id: number, input: ProjectUpdate): Promise<ProjectRow | null> {
  return projectRepo.update(id, input);
}

/** `true` if a row was deleted, `false` if the id was already gone. */
export async function deleteProject(id: number): Promise<boolean> {
  return projectRepo.remove(id);
}

/**
 * Move one project to the position it now occupies, and return the rows that had to be
 * renumbered for it.
 *
 * THE ORDER IS COMPUTED HERE, NOT SENT BY THE CLIENT. The action receives the record that
 * moved and the record it now FOLLOWS (`afterId`, `null` for first), and this function reads
 * the current order and works out what that means. The alternative — the client posting all
 * seventy-six ids in their new order — carries seventy-six numbers that all have to be
 * re-validated, and silently reverts every change made by anyone else since the page loaded.
 *
 * The arithmetic itself is `planReorder` in `common/utils/reorder.ts`, which is pure and
 * carries the rest of the reasoning: why an anchor beats an absolute index under a concurrent
 * edit, and why it renumbers by position rather than swapping two `sortOrder` values.
 *
 * Returns `null` when nothing happened — an unknown id, an anchor that no longer exists
 * (deleted in another tab), or a drop back where the row already was. All three are stale
 * requests rather than failures; the caller answers them with a success that purges nothing
 * and lets the client refresh onto the truth.
 */
export async function moveProject(
  id: number,
  afterId: number | null,
): Promise<{ moved: ProjectRow; changed: ProjectRow[] } | null> {
  // The displayed order (year, then `sortOrder`), which is what `planReorder` needs: it
  // renumbers by position in it.
  const rows = await listOrdered();
  const plan = planReorder(rows, id, afterId);
  if (!plan) return null;

  // Write only what changed. On a settled archive that is the moved row plus the ones it
  // passed; on a list with pre-existing ties it is however many it takes to repair them.
  await Promise.all(
    plan.writes.map(write => projectRepo.update(write.row.id, { sortOrder: write.sortOrder })),
  );

  return { moved: plan.moved, changed: plan.writes.map(write => write.row) };
}
