// src/common/services/taxonomy-service.ts
/**
 * RING 3 — what a page or an action calls to read and write the editable taxonomy.
 *
 * Same shape as `project-service.ts`: a cached, public half at the top, an uncached
 * bilingual half for the dashboard below the divider, and its repository is the only thing
 * it imports downward — with one deliberate exception, stated where it happens.
 *
 * ─── CACHING ──────────────────────────────────────────────────────────────────────
 * `'use cache'` + `cacheLife('max')` + `cacheTag(CACHE_TAGS.taxonomy)` on the public read.
 * No timer, for the reason recorded in `project-service.ts`: a term changes when an editor
 * saves and at no other moment, and every term write purges its tags explicitly. The tag
 * comes from `./cache-tags`, never as a literal — a purge under a string that was never set
 * is a no-op, and a no-op purge is invisible until somebody notices the site is stale.
 *
 * ─── WHY THIS SERVICE READS THREE OTHER REPOSITORIES ──────────────────────────────
 * `getTaxonomyUsage` and `deleteTaxonomyTerm` need to know how many CONTENT rows carry a
 * value, which is a question about `projects`, `design_works` and `media` rather than about
 * `taxonomy_terms`. That is the nature of a taxonomy: it is the one resource whose meaning
 * is defined by the rows that reference it. The reads still go downward — a service reading
 * repositories is the sanctioned direction, and the alternative (a service importing three
 * other services) would be sideways and would drag their caching decisions in with it.
 */
import 'server-only';
import { cacheLife, cacheTag } from 'next/cache';
import {
  taxonomySubjectEnum,
  type TaxonomySubject,
  type TaxonomyTermRow,
} from '@/common/schemas/taxonomy';
import {
  FILTER_YEAR_MAX,
  FILTER_YEAR_MIN,
  isFilterYear,
  isTermKind,
  type FilterAxisRow,
} from '@/common/schemas/filter-axis';
import type { RecordFilters } from '@/common/schemas/filters';
import { planReorder } from '@/common/utils/reorder';
import * as taxonomyRepo from './taxonomy-repository';
import * as axisRepo from './filter-axis-repository';
import * as projectRepo from './project-repository';
import * as designWorkRepo from './design-work-repository';
import * as mediaRepo from './media-repository';
import { CACHE_TAGS } from './cache-tags';

/**
 * EVERY term for one subject, in editor order — hidden ones included.
 *
 * This is the only taxonomy read the public site makes, and it deliberately does NOT filter
 * on `visible`, even though the rails only ever offer visible terms. Filtering here was the
 * first implementation and it is wrong, which end-to-end verification caught and reading did
 * not: with only the visible terms in hand, a term an editor had just hidden is
 * indistinguishable from a value nobody ever declared, so `optionsForAxis`' append rule puts
 * it straight back on the rail carrying its raw English value. Hiding would demote a label
 * and change nothing else.
 *
 * So the flag travels with the row and `optionsForAxis` applies it, where the two cases can
 * be told apart. See that function's header for the three-way rule.
 *
 * A CALLER THAT CACHES THE COMPOSITION MUST TAG `CACHE_TAGS.taxonomy` ITSELF. Nesting a
 * cached function inside another does not lift the inner entry's tags onto the outer one:
 * purging `taxonomy-terms` would refresh this function's entry and leave the composed rail
 * exactly as stale as before. `getProjectFilters` spells both tags out for that reason.
 */
export async function getPublicTerms(subject: TaxonomySubject): Promise<TaxonomyTermRow[]> {
  'use cache';
  cacheLife('max');
  cacheTag(CACHE_TAGS.taxonomy);

  return taxonomyRepo.listBySubject(subject);
}

/* ═════════════════════════════════════════════════════════════════════════════════ *
 *  THE DASHBOARD HALF                                                                *
 *                                                                                     *
 *  Everything above this line is a cached read for the public site. Everything below  *
 *  is UNCACHED, for the two reasons `project-service.ts` states at its own divider:    *
 *  the dashboard needs BOTH locales at once — a term editor puts `labelEn` and         *
 *  `labelFa` side by side in one row, which is the whole point of a column pair — and  *
 *  it must never be shown a stale value. An editor shown the label they just replaced  *
 *  cannot tell a stale cache from a failed save, and will save again.                  *
 * ═════════════════════════════════════════════════════════════════════════════════ */

/**
 * Narrow a stored `subject` back to the union, or `null`.
 *
 * The read schema types it as a plain string on purpose (see `schemas/taxonomy.ts`), so
 * this is where that tolerance is paid for rather than cast away. A row naming a subject
 * this app does not have is treated as not found — it belongs to nothing on screen, so
 * there is no correct thing to do with a move or a delete of it, and a cast would have
 * asserted otherwise.
 */
function subjectOf(term: TaxonomyTermRow): TaxonomySubject | null {
  return taxonomySubjectEnum.safeParse(term.subject).data ?? null;
}

/** Every term for one subject, hidden ones included. The editor edits what is there. */
export async function listTaxonomyRows(subject: TaxonomySubject): Promise<TaxonomyTermRow[]> {
  return taxonomyRepo.listBySubject(subject);
}

/**
 * Every record's `filters` for one subject — what the usage counts and the axis editor's
 * in-use refusal count over (prompt 24). A read of three repositories, for the reason the
 * header gives: a taxonomy is defined by the rows that reference it.
 */
export async function listRecordFilters(subject: TaxonomySubject): Promise<RecordFilters[]> {
  const rows =
    subject === 'project'
      ? await projectRepo.list()
      : subject === 'design'
        ? await designWorkRepo.list()
        : await mediaRepo.list();
  return rows.map(row => row.filters);
}

/** How many content rows carry each value, per axis key: `usage.status['Completed'] === 41`. */
export type TaxonomyUsage = Record<string, Record<string, number>>;

/**
 * The count beside every term in the editor, and the number an in-use delete refuses with.
 *
 * A count is the only thing that makes "can I delete this?" answerable without leaving the
 * page — and counting the values the ROWS carry rather than the terms that exist is what
 * makes it also answer "is anything using a value I never declared?", which is the case the
 * rails degrade for.
 *
 * SINCE PROMPT 24 IT COUNTS THE `filters` COLUMN, per axis KEY, for every axis a record
 * carries — the axes are rows now, so there is no fixed list of columns to walk. A `multi`
 * axis counts a record once against each value it holds: counting the joined string is the
 * mistake that makes a multi-type project vanish from a type filter.
 *
 * Counted in memory over rows the repositories already parse. Revisit at a few thousand rows.
 */
export async function getTaxonomyUsage(subject: TaxonomySubject): Promise<TaxonomyUsage> {
  const usage: TaxonomyUsage = {};
  for (const filters of await listRecordFilters(subject)) {
    for (const [key, values] of Object.entries(filters)) {
      const bucket = (usage[key] ??= {});
      for (const value of new Set(values)) bucket[value] = (bucket[value] ?? 0) + 1;
    }
  }
  return usage;
}

/* ── The write-time filter check ────────────────────────────────────────────────── */

/**
 * One problem with a record's `filters`, and the axis it is about — `null` for a key that
 * names no axis of the subject. The dashboard's guard turns each into a 422 on the form field
 * that shows that axis (`checkFilters`), which is interface knowledge this ring does not have.
 */
export interface FilterIssue {
  axis: FilterAxisRow | null;
  key: string;
  message: string;
}

/**
 * THE WRITE-PATH ENFORCEMENT, in the place that replaced `z.enum` in prompt 9 and — since
 * prompt 24 — the fixed axis columns too. A Server Action is a public endpoint, so something
 * has to stop a crafted POST storing an arbitrary value, and that needs two tables:
 *
 *  1. every key names an AXIS of this subject (`filter_axes`);
 *  2. every VISIBLE, REQUIRED axis has a value — a hidden axis is not required, because a
 *     form that does not show a field cannot be asked to fill it;
 *  3. a `single` or `year` axis holds at most one value;
 *  4. a `year` value is a four-digit year in bounds;
 *  5. every value on a term axis is a TERM of it (`taxonomy_terms`).
 *
 * ─── HIDDEN AXES AND HIDDEN TERMS STILL VALIDATE ──────────────────────────────────
 * Checked against ALL axes and ALL terms, hidden ones included. Hiding takes an option off
 * the public rail; it does not retract the value from the records that carry it, and those
 * records must stay saveable — checking against the visible set would make every save of an
 * older record fail on a field the editor never touched.
 *
 * An empty list means everything checked out.
 */
export async function filterIssues(
  subject: TaxonomySubject,
  filters: RecordFilters,
): Promise<FilterIssue[]> {
  const [axes, terms] = await Promise.all([
    axisRepo.listBySubject(subject),
    taxonomyRepo.listBySubject(subject),
  ]);
  const byKey = new Map(axes.map(axis => [axis.key, axis]));
  const declared = new Set(terms.map(term => `${term.axis} ${term.value}`));
  const issues: FilterIssue[] = [];

  for (const key of Object.keys(filters)) {
    if (!byKey.has(key)) {
      issues.push({
        axis: null,
        key,
        message: `“${key}” is not a filter of this record. Add it in the filter editor above the list first.`,
      });
    }
  }

  for (const axis of axes) {
    const values = filters[axis.key] ?? [];
    const label = axis.labelEn;

    if (values.length === 0) {
      if (axis.visible && axis.required) {
        issues.push({ axis, key: axis.key, message: `Choose a value for “${label}”.` });
      }
      continue;
    }
    if (axis.kind !== 'multi' && values.length > 1) {
      issues.push({ axis, key: axis.key, message: `Only one value for “${label}”.` });
      continue;
    }
    if (axis.kind === 'year') {
      if (!values.every(isFilterYear)) {
        issues.push({
          axis,
          key: axis.key,
          message: `A four-digit year between ${FILTER_YEAR_MIN} and ${FILTER_YEAR_MAX}.`,
        });
      }
      continue;
    }
    if (isTermKind(axis.kind)) {
      const unknown = values.filter(value => !declared.has(`${axis.key} ${value}`));
      if (unknown.length > 0) {
        // Names the values AND where to add them. A bare "invalid" would leave an editor
        // guessing which of three types was the problem.
        issues.push({
          axis,
          key: axis.key,
          message: `${unknown.map(value => `“${value}”`).join(', ')} ${
            unknown.length === 1 ? 'is not a' : 'are not'
          } “${label}” term. Add it in the taxonomy editor above the list first.`,
        });
      }
    }
  }
  return issues;
}

/* ── Writes ────────────────────────────────────────────────────────────────────────
   Thin, like every other service's writes. The ACTION re-authorizes, re-validates and
   purges the two cache tags; the REPOSITORY parses the row back. What is here is the
   arithmetic neither of them can do: where a new term goes, what "one position up" means,
   and whether a delete is allowed at all.
   ──────────────────────────────────────────────────────────────────────────────────── */

/**
 * A create lands, collides with the unique index on (subject, axis, value), or names an axis
 * that cannot hold terms — none on this subject, or a `year` axis (prompt 24).
 */
export type TaxonomyCreateOutcome =
  | { status: 'created'; term: TaxonomyTermRow }
  | { status: 'duplicate'; term: TaxonomyTermRow }
  | { status: 'no-axis' };

/**
 * Add a term to an axis, placed LAST.
 *
 * Last rather than first, which is the opposite of `createProject` — and the difference is
 * the point. A project is an archive entry and the newest belongs at the top; an option list
 * has an authored order that a reader learns, and dropping a new option at the head of it
 * displaces every position they already know. The arrows move it from there.
 *
 * The duplicate is checked HERE rather than left to the unique index, so the editor gets a
 * field-level message naming the existing term instead of an opaque constraint error. The
 * index is still the backstop for the race between this read and the insert — see the
 * repository.
 */
export async function createTaxonomyTerm(input: {
  subject: TaxonomySubject;
  axis: string;
  value: string;
  labelEn: string;
  labelFa: string;
  visible: boolean;
}): Promise<TaxonomyCreateOutcome> {
  // The axis is a row now, not an enum: it must be an axis of this subject whose values are
  // terms. A term on a `year` axis, or on a key no axis has, would be an option nothing shows.
  const axis = (await axisRepo.listBySubject(input.subject)).find(row => row.key === input.axis);
  if (!axis || !isTermKind(axis.kind)) return { status: 'no-axis' };

  const existing = await taxonomyRepo.listBySubject(input.subject);

  const collision = existing.find(term => term.axis === input.axis && term.value === input.value);
  if (collision) return { status: 'duplicate', term: collision };

  const onAxis = existing.filter(term => term.axis === input.axis);
  const last = onAxis.length === 0 ? -1 : Math.max(...onAxis.map(term => term.sortOrder));

  const term = await taxonomyRepo.create({ ...input, sortOrder: last + 1 });
  return { status: 'created', term };
}

/**
 * Change what a term SAYS, never what it is.
 *
 * `value` is not a parameter and cannot become one without the transaction described in
 * AGENTS.md's resolved decision: a rename has to rewrite every content row holding the old
 * string in the same transaction, and a partial rename is data corruption behind a green
 * toast. `null` when the id is gone — a concurrent delete, not an error.
 */
export async function updateTaxonomyTerm(
  id: number,
  input: { labelEn: string; labelFa: string },
): Promise<TaxonomyTermRow | null> {
  return taxonomyRepo.update(id, input);
}

/** The non-destructive way to take an option off the site. `null` when the id is gone. */
export async function setTaxonomyTermVisible(
  id: number,
  visible: boolean,
): Promise<TaxonomyTermRow | null> {
  return taxonomyRepo.update(id, { visible });
}

/**
 * What happened to a delete. Three outcomes, because two of them are not failures of the
 * same kind: `missing` is a stale page, `in-use` is a refusal with a reason and a number.
 */
export type TaxonomyDeleteOutcome =
  { status: 'deleted' } | { status: 'missing' } | { status: 'in-use'; count: number };

/**
 * Delete a term, unless records are using it.
 *
 * DELETING AN IN-USE TERM WOULD SILENTLY ORPHAN ROWS. Nothing would break loudly — there is
 * no foreign key, by design — and that is exactly the problem: the records keep their value,
 * the value keeps rendering, and the only symptom is that the option is gone from the rail
 * and nobody can explain why. So it is refused, with the count, and the editor points at the
 * visible toggle, which does what the person actually wanted without touching a row.
 *
 * The count comes from `getTaxonomyUsage`, so the number in the refusal is the same number
 * the editor was already showing beside the term.
 */
export async function deleteTaxonomyTerm(id: number): Promise<TaxonomyDeleteOutcome> {
  const term = await taxonomyRepo.byId(id);
  if (!term) return { status: 'missing' };

  const subject = subjectOf(term);
  if (!subject) return { status: 'missing' };

  const usage = await getTaxonomyUsage(subject);
  const count = usage[term.axis]?.[term.value] ?? 0;
  if (count > 0) return { status: 'in-use', count };

  return (await taxonomyRepo.remove(id)) ? { status: 'deleted' } : { status: 'missing' };
}

/**
 * Move one term WITHIN ITS OWN AXIS.
 *
 * Within its axis is the whole subtlety: the table holds every axis of every subject, so the
 * row physically above a project `status` term may be a project `type` term. Reordering
 * against the table's order rather than the axis's would move two options that never appear
 * in the same list — which is also why the anchor is looked up among the SIBLINGS below and
 * an `afterId` naming a term on another axis is rejected as unknown.
 *
 * The action sends `{ id, afterId }` — the term and the term it now follows, `null` for
 * first. `planReorder` in `common/utils/reorder.ts` carries the reasoning for that shape and
 * for renumbering by index rather than swapping two values; the tie-repair half matters more
 * here than anywhere else, because every term starts at the column default of 0 and ties are
 * the NORMAL state of a freshly seeded axis.
 *
 * `null` for an unknown id, an anchor no longer on this axis, or a drop that travelled
 * nowhere. All three are "nothing happened" rather than failures.
 */
export async function moveTaxonomyTerm(
  id: number,
  afterId: number | null,
): Promise<{ moved: TaxonomyTermRow; subject: TaxonomySubject } | null> {
  const term = await taxonomyRepo.byId(id);
  if (!term) return null;

  const subject = subjectOf(term);
  if (!subject) return null;

  const siblings = (await taxonomyRepo.listBySubject(subject)).filter(
    row => row.axis === term.axis,
  );

  const plan = planReorder(siblings, id, afterId);
  if (!plan) return null;

  // Write only what changed: two rows on a settled axis, more on one with ties to repair.
  await Promise.all(
    plan.writes.map(write => taxonomyRepo.update(write.row.id, { sortOrder: write.sortOrder })),
  );

  return { moved: plan.moved, subject };
}
