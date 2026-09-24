// src/common/services/fact-label-service.ts
/**
 * RING 3 — the fact labels (prompt 21): what a page or an action calls to read and write
 * `fact_labels`.
 *
 * The shape of `taxonomy-service.ts`: a cached public half above the divider, an uncached
 * dashboard half below it, and — for the same reason that file gives — reads of the three
 * content repositories for the usage counts. A label is defined by the rows that name it,
 * so "can I delete this?" is a question about `projects`, `design_works` and `media`.
 *
 * ─── CACHING ──────────────────────────────────────────────────────────────────────
 * `'use cache'` + `cacheLife('max')` + `cacheTag(CACHE_TAGS.factLabels)` on the one public
 * read. A label changes when an editor saves and at no other moment, and every label write
 * purges the tag. The detail reads that compose this one tag themselves with it too —
 * nesting does not lift a tag onto the caller's entry (see `getPublicTerms`).
 */
import 'server-only';
import { cacheLife, cacheTag } from 'next/cache';
import { factLabelKey, type FactLabelRow } from '@/common/schemas/fact-label';
import type { CreditItem } from '@/common/schemas/credit';
import { planReorder } from '@/common/utils/reorder';
import * as factLabelRepo from './fact-label-repository';
import * as projectRepo from './project-repository';
import * as designWorkRepo from './design-work-repository';
import * as mediaRepo from './media-repository';
import { CACHE_TAGS } from './cache-tags';

/**
 * EVERY label, hidden ones included — `resolveCredits` applies the flag, where a hidden
 * label and a deleted one can still be told apart. The one label read the public site makes.
 */
export async function getPublicFactLabels(): Promise<FactLabelRow[]> {
  'use cache';
  cacheLife('max');
  cacheTag(CACHE_TAGS.factLabels);

  return factLabelRepo.list();
}

/* ═════════════════════════════════════════════════════════════════════════════════ *
 *  THE DASHBOARD HALF — bilingual and UNCACHED, for the reason every service here      *
 *  gives: an editor shown the label they just replaced cannot tell a stale cache from  *
 *  a failed save, and will save again.                                                 *
 * ═════════════════════════════════════════════════════════════════════════════════ */

/** Every label, hidden ones included, in the order the dashboard lists them. */
export async function listFactLabelRows(): Promise<FactLabelRow[]> {
  return factLabelRepo.list();
}

/** How many RECORDS name each label: `usage[labelId] === 12`. A record counts once per label. */
export type FactLabelUsage = Record<number, number>;

/**
 * The count beside each label in the editor, and the number an in-use delete refuses with.
 *
 * Counted in memory over rows the repositories already parse — 77 projects, 9 design works,
 * 15 media entries — for the reason `getTaxonomyUsage` gives: a `json_each` query per table
 * would be three more queries and a second definition of what "uses" means.
 */
export async function getFactLabelUsage(): Promise<FactLabelUsage> {
  const [projects, designWorks, media] = await Promise.all([
    projectRepo.list(),
    designWorkRepo.list(),
    mediaRepo.list(),
  ]);

  const usage: FactLabelUsage = {};
  for (const row of [...projects, ...designWorks, ...media]) {
    for (const labelId of new Set(row.credits.map(credit => credit.labelId))) {
      usage[labelId] = (usage[labelId] ?? 0) + 1;
    }
  }
  return usage;
}

/**
 * THE WRITE-PATH CHECK on a record's fact rows, the counterpart of `unknownTermErrors`.
 *
 * The write schema proves each `labelId` is a positive integer; only a table can say it
 * names a label. Checked against ALL labels, hidden ones included: hiding a label takes its
 * rows off the site, it does not make the records carrying them unsaveable.
 *
 * `{ [field]: [message] }`, the envelope every 422 here uses, so `RecordForm` binds it onto
 * the facts field with no new branch. Empty means everything checked out.
 */
export async function unknownFactLabelErrors(
  credits: readonly Pick<CreditItem, 'labelId'>[],
  field = 'credits',
): Promise<Record<string, string[]>> {
  if (credits.length === 0) return {};
  const declared = new Set((await factLabelRepo.list()).map(label => label.id));
  const unknown = [...new Set(credits.map(credit => credit.labelId))].filter(
    id => !declared.has(id),
  );
  if (unknown.length === 0) return {};
  return {
    [field]: [
      unknown.length === 1
        ? `Fact label #${unknown[0]} does not exist. Add it under Fact labels first, or remove the row.`
        : `Fact labels ${unknown.map(id => `#${id}`).join(', ')} do not exist. Add them under Fact labels first, or remove the rows.`,
    ],
  };
}

/* ── Writes ──────────────────────────────────────────────────────────────────────
   Thin, like every other service's writes: the ACTION re-authorizes, re-validates and
   purges; the REPOSITORY parses the row back. What is here is what neither can do —
   whether a text collides, where a new label goes, and whether a delete is allowed.
   ──────────────────────────────────────────────────────────────────────────────── */

export type FactLabelField = 'labelEn' | 'labelFa';

/** Which of the two texts already belongs to another label, if either does. */
function collision(
  labels: readonly FactLabelRow[],
  input: { labelEn: string; labelFa: string },
  exceptId?: number,
): FactLabelField | null {
  const others = labels.filter(label => label.id !== exceptId);
  if (others.some(label => factLabelKey(label.labelEn) === factLabelKey(input.labelEn))) {
    return 'labelEn';
  }
  if (others.some(label => factLabelKey(label.labelFa) === factLabelKey(input.labelFa))) {
    return 'labelFa';
  }
  return null;
}

export type FactLabelCreateOutcome =
  { status: 'created'; label: FactLabelRow } | { status: 'duplicate'; field: FactLabelField };

/**
 * Add a label, placed LAST — the same choice `createTaxonomyTerm` makes: a list with an
 * authored order should not have its head displaced by whatever was added most recently.
 *
 * The collision is checked here, loosely (`factLabelKey`), so the editor is told on the
 * field; the unique indexes are the backstop for the race and for exact duplicates.
 */
export async function createFactLabel(input: {
  labelEn: string;
  labelFa: string;
}): Promise<FactLabelCreateOutcome> {
  const existing = await factLabelRepo.list();

  const field = collision(existing, input);
  if (field) return { status: 'duplicate', field };

  const last = existing.length === 0 ? -1 : Math.max(...existing.map(label => label.sortOrder));
  const label = await factLabelRepo.create({ ...input, sortOrder: last + 1, visible: true });
  return { status: 'created', label };
}

export type FactLabelUpdateOutcome =
  | { status: 'updated'; label: FactLabelRow }
  | { status: 'missing' }
  | { status: 'duplicate'; field: FactLabelField };

/**
 * Rename a label. Unlike a taxonomy term's value this is safe to change: records store the
 * ID, so the new text reaches every page through the `fact-labels` tag and there is no
 * copy of the old one anywhere to rewrite.
 */
export async function updateFactLabel(
  id: number,
  input: { labelEn: string; labelFa: string },
): Promise<FactLabelUpdateOutcome> {
  const existing = await factLabelRepo.list();
  if (!existing.some(label => label.id === id)) return { status: 'missing' };

  const field = collision(existing, input, id);
  if (field) return { status: 'duplicate', field };

  const label = await factLabelRepo.update(id, input);
  return label ? { status: 'updated', label } : { status: 'missing' };
}

/** The non-destructive way to take a label's rows off the site. `null` when the id is gone. */
export async function setFactLabelVisible(
  id: number,
  visible: boolean,
): Promise<FactLabelRow | null> {
  return factLabelRepo.update(id, { visible });
}

export type FactLabelDeleteOutcome =
  { status: 'deleted' } | { status: 'missing' } | { status: 'in-use'; count: number };

/**
 * Delete a label, unless records name it.
 *
 * There is no foreign key, so the database would accept the delete — and every record's
 * row naming it would silently drop out of its page. Refused with the count instead, as
 * `deleteTaxonomyTerm` refuses; the editor points at the visible toggle.
 */
export async function deleteFactLabel(id: number): Promise<FactLabelDeleteOutcome> {
  const label = await factLabelRepo.byId(id);
  if (!label) return { status: 'missing' };

  const count = (await getFactLabelUsage())[id] ?? 0;
  if (count > 0) return { status: 'in-use', count };

  return (await factLabelRepo.remove(id)) ? { status: 'deleted' } : { status: 'missing' };
}

/**
 * Move one label to follow `afterId` (`null` = first). `planReorder` carries the reasoning
 * for the shape and for renumbering by position; `null` back is "nothing happened".
 */
export async function moveFactLabel(
  id: number,
  afterId: number | null,
): Promise<{ moved: FactLabelRow } | null> {
  const plan = planReorder(await factLabelRepo.list(), id, afterId);
  if (!plan) return null;

  await Promise.all(
    plan.writes.map(write => factLabelRepo.update(write.row.id, { sortOrder: write.sortOrder })),
  );
  return { moved: plan.moved };
}
