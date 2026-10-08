// src/modules/dashboard/lib/taxonomy-guard.ts
/**
 * The write-time FILTER check, as one clause a content action can drop in — the taxonomy
 * check of prompt 9, widened to the axes in prompt 24.
 *
 * ─── WHY IT IS HERE AND NOT IN EACH ACTION FILE ───────────────────────────────────
 * Three actions files need the identical five lines, and this is a PLAIN module rather than
 * a sixth export from any of them. Every export from a `'use server'` file becomes a public
 * POST endpoint with a stable id in the client bundle, so a helper exported "just for reuse"
 * from `project-actions.ts` would be an endpoint that reports whether an arbitrary string is
 * a term — reachable by anyone, with no session behind it. Importing a plain module into
 * three `'use server'` files publishes nothing.
 *
 * ─── WHAT IT REPLACED ─────────────────────────────────────────────────────────────
 * `z.enum(projectStatusValues)` in the submission schema. That was the only thing standing
 * between a crafted POST and an arbitrary status, and it stopped being usable the moment
 * terms became editable: a status added five minutes ago would be rejected as invalid by
 * code that shipped last week. The check is a table lookup now, in the service, and this is
 * where its answer becomes the same `{ ok: false, status: 422, body: fieldErrors }` envelope
 * every other validation failure in the app already uses — so `RecordForm` binds it onto the
 * offending input with no new branch anywhere.
 *
 * IT RUNS AFTER THE SCHEMA PARSE, NOT INSTEAD OF IT. The schema still refuses an unexpected
 * key, a missing field and an empty string; this only answers "is that string a term".
 */
import 'server-only';
import { toActionResult, type ActionResult } from '@/common/services/action-result';
import { filterIssues } from '@/common/services/taxonomy-service';
import type { RecordFilters } from '@/common/schemas/filters';
import type { TaxonomySubject } from '@/common/schemas/taxonomy';
import { filterFieldName } from '../schemas/filters-form';

/**
 * `null` when every value checks out; otherwise the failure result to return as-is.
 *
 * The call site reads `const invalid = await checkFilters(...); if (invalid) return invalid;`
 * — the same shape as the `requireSession()` gate above it, and a shape the compiler checks.
 *
 * ─── SINCE PROMPT 24 IT CHECKS THE WHOLE `filters` OBJECT ─────────────────────────
 * It was `checkTaxonomy(subject, [{ field, axis, values }])`, one entry per fixed column. The
 * axes are rows now, so it takes the record's `filters` and `filterIssues` checks every key
 * against `filter_axes` and every value against `taxonomy_terms` (that function's header
 * lists the five rules). Each problem becomes a 422 on the form field that SHOWS its axis
 * (`filterFieldName`: `filters.type`, `filters.status.0`), so `RecordForm` binds it onto the
 * control; a key that names no axis is filed under `filters`.
 *
 * A database failure during the lookup comes back as the normalized result `toActionResult`
 * produces rather than as a throw, because this runs inside an action and an action never
 * throws for an expected failure.
 */
export async function checkFilters(
  subject: TaxonomySubject,
  filters: RecordFilters,
): Promise<ActionResult<never> | null> {
  const issues = await toActionResult(() => filterIssues(subject, filters));
  if (!issues.ok) return issues;
  if (issues.data.length === 0) return null;

  const body: Record<string, string[]> = {};
  for (const issue of issues.data) {
    const field = issue.axis ? filterFieldName(issue.axis) : 'filters';
    (body[field] ??= []).push(issue.message);
  }
  return { ok: false, status: 422, body };
}
