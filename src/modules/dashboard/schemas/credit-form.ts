// src/modules/dashboard/schemas/credit-form.ts
/**
 * The fact rows' contract on the three record forms (prompt 21) — projects, design works and
 * media all carry the same `credits` list, so its form and submission halves are written
 * once, here, and spread into each resource's own schemas.
 *
 * Same two-schema split as every editor in this module: the FORM half carries copy for
 * `zodResolver`, the SUBMISSION half carries none and is what a Server Action (and the
 * importer's `POST /api/projects`) parses.
 *
 * ─── A ROW IS REQUIRED IN BOTH LANGUAGES ──────────────────────────────────────────
 * AGENTS.md's "required means required" (prompt 14): a row with an English value and no
 * Persian one is refused at the Persian box, not published half-translated. A row is one
 * fact shown on both pages, so there is no one-language row to allow.
 *
 * ─── `labelId` IS A NUMBER IN THE FORM, TOO ───────────────────────────────────────
 * The select holds a string, as every HTML select does; `CreditRowsField` converts at the
 * control, so the form value, the submission and the stored JSON are the same number and no
 * layer has to thread a string -> number transform. `0` is "not chosen yet" and fails the
 * `min(1)` below with a sentence, rather than reaching the server.
 *
 * Whether a chosen id NAMES a label is a table lookup, so the action checks it after the
 * parse (`checkFactLabels`), the way `checkTaxonomy` checks a term.
 */
import { z } from 'zod';
import type { CreditItem, CreditWrite } from '@/common/schemas/credit';
import { requiredText } from './shared';

/* ── The form half — carries copy ─────────────────────────────────────────────── */

export const creditFormItemSchema = z.object({
  labelId: z.number().int().min(1, 'Choose a fact label.'),
  valueEn: requiredText('An English value is required.'),
  valueFa: requiredText('A Persian value is required — a fact row is shown in both languages.'),
});

export type CreditFormItem = z.infer<typeof creditFormItemSchema>;

export const creditsFormField = z.array(creditFormItemSchema);

/** What "Add fact" appends: no label chosen, both values empty — invalid until filled in. */
export const EMPTY_CREDIT_ROW: CreditFormItem = { labelId: 0, valueEn: '', valueFa: '' };

/* ── The submission half — carries no copy ────────────────────────────────────── */

/**
 * `strictObject` per row, like the record around it: an unexpected key inside a row would
 * otherwise be written into the stored JSON verbatim.
 */
export const creditSubmissionItemSchema = z.strictObject({
  labelId: z.number().int().positive(),
  valueEn: requiredText('required'),
  valueFa: requiredText('required'),
});

export const creditsSubmissionField = z.array(creditSubmissionItemSchema);

/* ── Mapping ──────────────────────────────────────────────────────────────────── */

/** Stored rows -> the values the form mounts with. A copy, so the form never aliases the row. */
export function toCreditFormItems(rows: readonly CreditItem[]): CreditFormItem[] {
  return rows.map(({ labelId, valueEn, valueFa }) => ({ labelId, valueEn, valueFa }));
}

/**
 * The parsed submission -> the column. Values are stored as typed, never trimmed — the
 * rule every translated field here follows, because Persian text carries meaningful ZWNJs.
 */
export function toCreditColumns(
  items: readonly z.output<typeof creditSubmissionItemSchema>[],
): CreditWrite[] {
  return items.map(({ labelId, valueEn, valueFa }) => ({ labelId, valueEn, valueFa }));
}
