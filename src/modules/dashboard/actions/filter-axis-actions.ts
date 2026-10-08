// src/modules/dashboard/actions/filter-axis-actions.ts
'use server';
/**
 * Every write to the `filter_axes` table (prompt 24). Five actions, the shape
 * `taxonomy-actions.ts` states clause for clause — read that file's header and
 * `project-actions.ts`'s first; this one records only what is particular to an axis.
 *
 *  1. `readSession()` FIRST, before any parse.
 *  2. An exact `strictObject` submission schema, answering 422 with `fieldErrors`. The update
 *     schema has no `key` and no `kind` (D2), so a POST carrying either is REFUSED.
 *  3. A SERVICE through `toActionResult`.
 *  4. On success, the TWO-TAG PURGE: `taxonomy-terms` and the subject's collection tag
 *     (`taxonomySubjectTag`) — an axis is part of every rail, facts table and list order the
 *     subject composes, and nesting does not lift a tag. The subject is read from the ROW the
 *     write returned, never from an argument, so a crafted POST cannot purge the wrong one.
 *
 * A duplicate key answers 409 on `key`; an axis a record carries a value on answers 409 with
 * `{ count }` and is not deleted — `DeleteRecordDialog.resolveRefusal` then points at the
 * visible toggle, exactly as a term delete does.
 *
 * Nothing that is not an action is exported: every export from a `'use server'` file is a
 * public endpoint.
 */
import { z } from 'zod';
import { updateTag } from 'next/cache';
import { CACHE_TAGS, taxonomySubjectTag } from '@/common/services/cache-tags';
import { toActionResult, type ActionResult } from '@/common/services/action-result';
import {
  createFilterAxis,
  deleteFilterAxis,
  moveFilterAxis,
  setFilterAxisVisible,
  subjectOf,
  updateFilterAxis,
} from '@/common/services/filter-axis-service';
import { readSession } from '@/common/services/session';
import type { FilterAxisRow } from '@/common/schemas/filter-axis';
import type { TaxonomySubject } from '@/common/schemas/taxonomy';
import {
  filterAxisCreateSubmissionSchema,
  filterAxisUpdateSubmissionSchema,
  filterAxisVisibilitySubmissionSchema,
} from '../schemas/filter-axis-form';
import { reorderSubmissionSchema } from '../schemas/reorder';

/** The 401 gate, spelled once. Any session status other than `'valid'` is a 401. */
async function requireSession(): Promise<{ ok: false; status: number } | null> {
  const session = await readSession();
  return session.status === 'valid' ? null : { ok: false, status: 401 };
}

/** The two-tag purge, never one without the other — see `taxonomy-actions.ts`. */
function purge(subject: TaxonomySubject): void {
  updateTag(CACHE_TAGS.taxonomy);
  updateTag(taxonomySubjectTag(subject));
}

/** Purge the subject the row belongs to — read from the row, never from the caller. */
function purgeFor(axis: Pick<FilterAxisRow, 'subject'>): void {
  const subject = subjectOf(axis);
  if (subject) purge(subject);
}

/**
 * Add an axis to a subject, LAST and NOT required unless the editor ticked it. A new axis
 * that was required by default would make every existing record unsaveable until each was
 * given a value on it.
 */
export async function createFilterAxisAction(
  input: unknown,
): Promise<ActionResult<{ id: number }>> {
  const denied = await requireSession();
  if (denied) return denied;

  const parsed = filterAxisCreateSubmissionSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, status: 422, body: z.flattenError(parsed.error).fieldErrors };
  }

  const result = await toActionResult(() => createFilterAxis(parsed.data));
  if (!result.ok) return result;

  if (result.data.status === 'duplicate') {
    return {
      ok: false,
      status: 409,
      body: { key: [`“${parsed.data.key}” is already a filter of this subject.`] },
    };
  }

  purgeFor(result.data.axis);
  return { ok: true, data: { id: result.data.axis.id } };
}

/** Change what an axis SAYS and whether it is required. Never its key or kind (D2). */
export async function updateFilterAxisAction(input: unknown): Promise<ActionResult> {
  const denied = await requireSession();
  if (denied) return denied;

  const parsed = filterAxisUpdateSubmissionSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, status: 422, body: z.flattenError(parsed.error).fieldErrors };
  }

  const { id, ...rest } = parsed.data;
  const result = await toActionResult(() => updateFilterAxis(id, rest));
  if (!result.ok) return result;
  if (result.data === null) return { ok: false, status: 404 };

  purgeFor(result.data);
  return { ok: true, data: undefined };
}

/**
 * Take an axis off the rail, the forms and the facts tables, or put it back — its own action,
 * for the reason the term toggle is one: it sends an INTENT, and folding it into the label
 * update would make a toggle post stale labels over an edit made in another tab.
 */
export async function setFilterAxisVisibilityAction(input: unknown): Promise<ActionResult> {
  const denied = await requireSession();
  if (denied) return denied;

  const parsed = filterAxisVisibilitySubmissionSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, status: 422, body: z.flattenError(parsed.error).fieldErrors };
  }

  const result = await toActionResult(() =>
    setFilterAxisVisible(parsed.data.id, parsed.data.visible),
  );
  if (!result.ok) return result;
  if (result.data === null) return { ok: false, status: 404 };

  purgeFor(result.data);
  return { ok: true, data: undefined };
}

/**
 * Delete an axis and its terms — refused with **409 and `{ count }`** while any record carries
 * a value on it. There is no foreign key from `filters`, so the database would accept the
 * delete and orphan every such value; the count is what lets the editor say how many records,
 * and point at the visible toggle instead.
 */
export async function deleteFilterAxisAction(input: unknown): Promise<ActionResult> {
  const denied = await requireSession();
  if (denied) return denied;

  const parsed = z.number().int().positive().safeParse(input);
  if (!parsed.success) {
    return { ok: false, status: 422, body: z.flattenError(parsed.error).fieldErrors };
  }

  const result = await toActionResult(() => deleteFilterAxis(parsed.data));
  if (!result.ok) return result;

  const outcome = result.data;
  if (outcome.status === 'in-use')
    return { ok: false, status: 409, body: { count: outcome.count } };
  if (outcome.status === 'missing') return { ok: false, status: 404 };

  purgeFor(outcome.axis);
  return { ok: true, data: undefined };
}

/** Move one axis within its subject: `{ id, afterId }`, like every reorderable list here. */
export async function moveFilterAxisAction(input: unknown): Promise<ActionResult> {
  const denied = await requireSession();
  if (denied) return denied;

  const parsed = reorderSubmissionSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, status: 422, body: z.flattenError(parsed.error).fieldErrors };
  }

  const result = await toActionResult(() => moveFilterAxis(parsed.data.id, parsed.data.afterId));
  if (!result.ok) return result;

  // `null` is "nothing moved" — a stale page or a hand-made request. Nothing is purged.
  if (result.data === null) return { ok: true, data: undefined };

  purge(result.data.subject);
  return { ok: true, data: undefined };
}
