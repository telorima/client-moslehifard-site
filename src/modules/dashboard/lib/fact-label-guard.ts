// src/modules/dashboard/lib/fact-label-guard.ts
/**
 * The write-time fact-label check (prompt 21), as one clause a content action can drop in —
 * the twin of `./taxonomy-guard`, and a plain module for the reason that file gives: an
 * export from a `'use server'` file is a public endpoint, and this one would answer "is 7 a
 * label id?" to anyone.
 *
 * It runs AFTER the strict parse. The schema proves every `labelId` is a positive integer and
 * both values are filled in; this answers the one thing only a table can: does that id name
 * a label. An unknown one is a 422 on the `credits` field, in the envelope `RecordForm`
 * already binds.
 */
import 'server-only';
import { toActionResult, type ActionResult } from '@/common/services/action-result';
import { unknownFactLabelErrors } from '@/common/services/fact-label-service';

/** `null` when every row names a label; otherwise the failure result to return as-is. */
export async function checkFactLabels(
  credits: readonly { labelId: number }[],
): Promise<ActionResult<never> | null> {
  const errors = await toActionResult(() => unknownFactLabelErrors(credits));
  if (!errors.ok) return errors;
  if (Object.keys(errors.data).length === 0) return null;
  return { ok: false, status: 422, body: errors.data };
}
