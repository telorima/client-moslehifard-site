// src/common/schemas/fact-label.ts
/**
 * The contract for `fact_labels` (prompt 21) — the left-hand side of a fact row on a detail
 * page: "Lead Architect", "Photographer", "Structure", in both languages.
 *
 * Shaped like `./taxonomy`'s term contract with the `subject` / `axis` / `value` columns
 * taken away: a content row names a label by its ID, so there is no stored string to keep
 * immutable and a rename is simply an update of the two labels.
 *
 * READ tolerant at the shape it can afford to be (the labels are plain strings), WRITE
 * exact. The dashboard's submission schemas (`modules/dashboard/schemas/fact-label-form.ts`)
 * are the ones an action parses; these describe what a column may hold.
 */
import { z } from 'zod';
import { pickLocale, type Locale } from './locale';

/* ── READ ─────────────────────────────────────────────────────────────────────── */

export const factLabelRowSchema = z.object({
  id: z.number(),
  labelEn: z.string(),
  labelFa: z.string(),
  sortOrder: z.number(),
  visible: z.boolean(),
  createdAt: z.date(),
  updatedAt: z.date(),
});

export type FactLabelRow = z.infer<typeof factLabelRowSchema>;

/* ── WRITE ────────────────────────────────────────────────────────────────────── */

export const factLabelCreateSchema = z.object({
  labelEn: z.string().min(1),
  labelFa: z.string().min(1),
  sortOrder: z.number().int(),
  visible: z.boolean(),
});

export type FactLabelCreate = z.infer<typeof factLabelCreateSchema>;

/** Every field optional: the reorder writes only `sortOrder`, the toggle only `visible`. */
export const factLabelUpdateSchema = factLabelCreateSchema.partial();

export type FactLabelUpdate = z.infer<typeof factLabelUpdateSchema>;

/* ── Reading a label ──────────────────────────────────────────────────────────── */

/** The label in one locale. A column pair, so this is a pick — no fallback, as everywhere. */
export function factLabelText(
  label: Pick<FactLabelRow, 'labelEn' | 'labelFa'>,
  locale: Locale,
): string {
  return pickLocale(locale, label.labelEn, label.labelFa);
}

/**
 * The key two labels are compared by when the service refuses a duplicate: trimmed, case
 * folded, runs of whitespace collapsed. "Lead Architect" and "lead  architect " would be
 * two rows to the unique index and one label to a reader — and to the bulk importer, which
 * matches a sheet's label loosely and would find both.
 */
export function factLabelKey(text: string): string {
  return text.trim().replace(/\s+/g, ' ').toLowerCase();
}
