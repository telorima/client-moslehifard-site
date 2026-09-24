// src/modules/dashboard/actions/fact-label-actions.ts
'use server';
/**
 * Every write to `fact_labels` (prompt 21). Five actions, the shape `taxonomy-actions.ts`
 * states clause for clause — read that file's header and `project-actions.ts`'s first:
 *
 *  1. `readSession()` FIRST, before any parse.
 *  2. Re-validate against a `strictObject` submission schema; 422 with `fieldErrors`.
 *  3. Call a SERVICE through `toActionResult`.
 *  4. Purge the exact tags, from `cache-tags.ts`, on success only.
 *
 * ─── WHAT IS DIFFERENT: EVERY PURGE IS FOUR TAGS ──────────────────────────────────
 *
 *   `fact-labels`     the label list, and every detail read that resolves a row against it
 *   `projects`        \
 *   `design-works`     }  every detail page of every subject, since any of them may name it
 *   `media`           /
 *
 * The detail reads already carry `fact-labels`, so that tag alone reaches them; the three
 * collection tags are the belt to it, because a label's rows can sit on a page of any of
 * the three subjects and a missed purge there is a stale page with a green toast.
 * `purgeFactLabels` is the set, spelled once.
 *
 * Neither helper is exported: every export from a `'use server'` file is a public endpoint.
 */
import { z } from 'zod';
import { updateTag } from 'next/cache';
import { CACHE_TAGS } from '@/common/services/cache-tags';
import { toActionResult, type ActionResult } from '@/common/services/action-result';
import {
  createFactLabel,
  deleteFactLabel,
  moveFactLabel,
  setFactLabelVisible,
  updateFactLabel,
  type FactLabelField,
} from '@/common/services/fact-label-service';
import { readSession } from '@/common/services/session';
import {
  factLabelCreateSubmissionSchema,
  factLabelUpdateSubmissionSchema,
  factLabelVisibilitySubmissionSchema,
} from '../schemas/fact-label-form';
import { reorderSubmissionSchema } from '../schemas/reorder';

async function requireSession(): Promise<{ ok: false; status: number } | null> {
  const session = await readSession();
  return session.status === 'valid' ? null : { ok: false, status: 401 };
}

/** The four-tag purge. See the header. */
function purgeFactLabels(): void {
  updateTag(CACHE_TAGS.factLabels);
  updateTag(CACHE_TAGS.projects);
  updateTag(CACHE_TAGS.designWorks);
  updateTag(CACHE_TAGS.media);
}

/**
 * The 409 for a text another label already has, named on the field that collided so
 * `RecordForm` binds it to that input rather than to the form.
 */
function duplicate(field: FactLabelField): {
  ok: false;
  status: 409;
  body: Record<string, string[]>;
} {
  return {
    ok: false,
    status: 409,
    body: {
      [field]: [
        field === 'labelEn'
          ? 'Another fact label already has this English text.'
          : 'Another fact label already has this Persian text.',
      ],
    },
  };
}

/** Add a label, last in the list and visible. 409 on a duplicate text. */
export async function createFactLabelAction(input: unknown): Promise<ActionResult<{ id: number }>> {
  const denied = await requireSession();
  if (denied) return denied;

  const parsed = factLabelCreateSubmissionSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, status: 422, body: z.flattenError(parsed.error).fieldErrors };
  }

  const result = await toActionResult(() => createFactLabel(parsed.data));
  if (!result.ok) return result;
  if (result.data.status === 'duplicate') return duplicate(result.data.field);

  purgeFactLabels();
  return { ok: true, data: { id: result.data.label.id } };
}

/**
 * Rename a label. Safe, unlike a taxonomy value: records store the id, so the new text
 * reaches every page through the purge below and nothing else has to be rewritten.
 */
export async function updateFactLabelAction(input: unknown): Promise<ActionResult> {
  const denied = await requireSession();
  if (denied) return denied;

  const parsed = factLabelUpdateSubmissionSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, status: 422, body: z.flattenError(parsed.error).fieldErrors };
  }

  const { id, ...labels } = parsed.data;
  const result = await toActionResult(() => updateFactLabel(id, labels));
  if (!result.ok) return result;
  if (result.data.status === 'missing') return { ok: false, status: 404 };
  if (result.data.status === 'duplicate') return duplicate(result.data.field);

  purgeFactLabels();
  return { ok: true, data: undefined };
}

/**
 * Take a label's rows off every page, or put them back. Its own action, sending an intent,
 * for the reason `setTaxonomyTermVisibilityAction` gives: folded into the rename it would
 * post the labels too and clobber an edit made in another tab.
 */
export async function setFactLabelVisibilityAction(input: unknown): Promise<ActionResult> {
  const denied = await requireSession();
  if (denied) return denied;

  const parsed = factLabelVisibilitySubmissionSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, status: 422, body: z.flattenError(parsed.error).fieldErrors };
  }

  const result = await toActionResult(() =>
    setFactLabelVisible(parsed.data.id, parsed.data.visible),
  );
  if (!result.ok) return result;
  if (result.data === null) return { ok: false, status: 404 };

  purgeFactLabels();
  return { ok: true, data: undefined };
}

/**
 * Delete a label nothing uses. **409 WITH THE COUNT** when records name it — there is no
 * foreign key, so the database would accept the delete and those rows would silently drop
 * off their pages. The editor branches on the status and reads `count`, never the sentence.
 */
export async function deleteFactLabelAction(input: unknown): Promise<ActionResult> {
  const denied = await requireSession();
  if (denied) return denied;

  const parsed = z.number().int().positive().safeParse(input);
  if (!parsed.success) {
    return { ok: false, status: 422, body: z.flattenError(parsed.error).fieldErrors };
  }

  const result = await toActionResult(() => deleteFactLabel(parsed.data));
  if (!result.ok) return result;

  const outcome = result.data;
  if (outcome.status === 'in-use')
    return { ok: false, status: 409, body: { count: outcome.count } };
  if (outcome.status === 'missing') return { ok: false, status: 404 };

  purgeFactLabels();
  return { ok: true, data: undefined };
}

/**
 * Move one label to follow another (`afterId`, `null` = first) — the intent-not-an-order
 * shape every list here uses. A no-op answers success and purges nothing.
 *
 * The order is the DASHBOARD's: a record's rows keep the order the record gives them, so
 * no public page changes and nothing needs purging beyond the label list itself.
 */
export async function moveFactLabelAction(input: unknown): Promise<ActionResult> {
  const denied = await requireSession();
  if (denied) return denied;

  const parsed = reorderSubmissionSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, status: 422, body: z.flattenError(parsed.error).fieldErrors };
  }

  const result = await toActionResult(() => moveFactLabel(parsed.data.id, parsed.data.afterId));
  if (!result.ok) return result;
  if (result.data === null) return { ok: true, data: undefined };

  updateTag(CACHE_TAGS.factLabels);
  return { ok: true, data: undefined };
}
