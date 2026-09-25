// src/common/schemas/credit.ts
/**
 * The `credits` column (prompt 21): the fact rows a project, design work or media entry
 * carries under the fixed rows of its facts table — "Lead Architect: Mansoureh Moslehi".
 *
 * Stored as ONE JSON array of `{ labelId, valueEn, valueFa }` for both locales, aligned by
 * row. The label text lives in `fact_labels` (`./fact-label`); a row holds only its id.
 *
 * Three stages, one per layer, and each is in exactly one place:
 *
 *   creditsColumn      READ    the repository's parse — NULL / junk / a bad item -> dropped
 *   toLocaleCredits    MAPPER  the locale mapper picks valueEn or valueFa; still pure
 *   resolveCredits     SERVICE the cached detail read attaches the label text, and drops
 *                              a row whose label is missing, hidden, or whose value is empty
 *
 * The name is the importer's word for these lines (`scripts/bulk-import/spec.ts`); the
 * dashboard calls them "Facts" and their labels "Fact labels". See AGENTS.md, prompt 21.
 */
import { z } from 'zod';
import { pickLocale, type Locale } from './locale';
import { factLabelText, type FactLabelRow } from './fact-label';

/* ── READ ─────────────────────────────────────────────────────────────────────── */

/** One stored row. Strict about the id, because an id that is not a positive integer names nothing. */
export const creditItemSchema = z.object({
  labelId: z.number().int().positive(),
  valueEn: z.string(),
  valueFa: z.string(),
});

export type CreditItem = z.infer<typeof creditItemSchema>;

/**
 * The column -> the rows that are readable.
 *
 * TOLERANT PER ITEM, which is deliberately more forgiving than `jsonArray`: `jsonArray`
 * degrades the WHOLE list to `[]` when one item fails, and for a facts table that would
 * make one hand-edited row take every credit on the page with it. Here a malformed item is
 * dropped and its siblings stay.
 *
 * NULL — which `ALTER TABLE ... ADD COLUMN` left on every row that existed before prompt 21
 * — and unparseable JSON both read as `[]`: the ban at the foot of AGENTS.md, pinned per
 * table by `__tests__/credit.test.ts`.
 */
export const creditsColumn = z
  .preprocess(value => {
    if (typeof value !== 'string') return value;
    try {
      return JSON.parse(value) as unknown;
    } catch {
      return [];
    }
  }, z.array(z.unknown()).catch([]))
  .transform(items =>
    items.flatMap(item => {
      const parsed = creditItemSchema.safeParse(item);
      return parsed.success ? [parsed.data] : [];
    }),
  );

/* ── WRITE ────────────────────────────────────────────────────────────────────── */

/**
 * One row as a write stores it. Both values are required — AGENTS.md's "required means
 * required", in both languages — and `strictObject`, so a crafted row cannot smuggle a key
 * into the stored JSON.
 */
export const creditWriteSchema = z.strictObject({
  labelId: z.number().int().positive(),
  valueEn: z.string().min(1),
  valueFa: z.string().min(1),
});

export type CreditWrite = z.infer<typeof creditWriteSchema>;

/* ── The two read-side steps ──────────────────────────────────────────────────── */

/** A row after the locale mapper: the label is still an id. */
export interface LocaleCredit {
  labelId: number;
  value: string;
}

/** A row as a page renders it. */
export interface Credit {
  label: string;
  value: string;
}

/** The mapper's step. A pick with no fallback, like every other translated field. */
export function toLocaleCredits(locale: Locale, rows: readonly CreditItem[]): LocaleCredit[] {
  return rows.map(row => ({
    labelId: row.labelId,
    value: pickLocale(locale, row.valueEn, row.valueFa),
  }));
}

/**
 * The service's step: attach the label text in this locale.
 *
 * A row is DROPPED, not rendered blank, when its label no longer exists (deleted from a
 * database shell — the dashboard refuses the delete), when the label is hidden (the owner
 * took it off the site), or when its value is empty in this locale (a row written outside
 * the dashboard, which requires both). Whitespace counts as empty, as `requiredText` does.
 */
export function resolveCredits(
  rows: readonly LocaleCredit[],
  labels: readonly Pick<FactLabelRow, 'id' | 'labelEn' | 'labelFa' | 'visible'>[],
  locale: Locale,
): Credit[] {
  const byId = new Map(labels.map(label => [label.id, label]));
  return rows.flatMap(row => {
    const label = byId.get(row.labelId);
    if (!label || !label.visible || row.value.trim() === '') return [];
    const text = factLabelText(label, locale);
    return text.trim() === '' ? [] : [{ label: text, value: row.value }];
  });
}

/**
 * A mapped record without its fact rows — what the LIST reads return (`ProjectSummary`).
 *
 * No card renders a credit, so a list neither resolves them (which would tag every index
 * with `fact-labels` and purge it on every label rename) nor ships the ids to the browser.
 */
export function withoutCredits<T extends { credits: unknown }>(record: T): Omit<T, 'credits'> {
  const { credits, ...rest } = record;
  void credits;
  return rest;
}
