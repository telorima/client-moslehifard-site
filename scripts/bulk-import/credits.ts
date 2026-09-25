// scripts/bulk-import/credits.ts
/**
 * A sheet's CREDITS ("Lead Architect: Mansoureh Moslehi" / "معمار ارشد: منصوره مصلحی") ->
 * the record's fact rows, `{ labelId, valueEn, valueFa }` — prompt 21.
 *
 * Until prompt 21 these lines were appended to the description as one last paragraph,
 * because the projects table had nowhere else to put them. They now go into `credits`, and
 * the site renders them as rows of the facts table.
 *
 * ─── HOW A LINE IS MATCHED ────────────────────────────────────────────────────────
 * A line's language comes from its LABEL (`spec.ts`), so the English and the Persian
 * credits arrive as two separate lists. An English line is matched against each fact
 * label's `labelEn`, a Persian line against `labelFa`, both through `matchKey` (case,
 * spacing, Persian letter variants, a trailing colon). Rows are keyed by the label they
 * matched: `valueEn` comes from the English line, `valueFa` from the Persian one. The order
 * is the English sheet's, then any label found only in Persian.
 *
 * ─── WHAT STOPS A FOLDER ──────────────────────────────────────────────────────────
 * A label that matches no fact label, and a label present in only one language. Both are
 * reported and the folder is not imported; it is imported on a re-run once the owner has
 * added the label (in the dashboard) or the missing line (in the sheet). The importer NEVER
 * creates a label — the rule it already follows for taxonomy terms (AGENTS.md, prompt 21,
 * decision ii): a label it made up would have no text in its other language, and the site
 * refuses a one-language row anyway.
 *
 * Pure: no I/O, so `scripts/move-credits.ts` reuses it for the credits already sitting in
 * imported descriptions, and `__tests__/credits.test.ts` covers it.
 */
import { matchKey } from './text';

/** What `GET /api/fact-labels` returns. */
export interface FactLabel {
  id: number;
  labelEn: string;
  labelFa: string;
}

export interface CreditLine {
  label: string;
  value: string;
}

export interface CreditRow {
  labelId: number;
  valueEn: string;
  valueFa: string;
}

export interface PairedCredits {
  rows: CreditRow[];
  /** One sentence per problem. Non-empty means the record must not be imported. */
  errors: string[];
}

/**
 * The labels the database is seeded with — migration `0005`'s one row. Used ONLY by
 * `--dry-run` when it cannot sign in, like `SEEDED_TERMS`: a real import always matches
 * against the live labels, whose ids this cannot know.
 */
export const SEEDED_FACT_LABELS: readonly FactLabel[] = [
  { id: 1, labelEn: 'Lead Architect', labelFa: 'معمار ارشد' },
];

/**
 * Pair the English and Persian credit lines through the fact labels.
 *
 * The same label twice in one language ("Design Team" on two lines) is one row, its values
 * joined with ", " — the rule `spec.ts` applies to a repeated known field.
 */
export function pairCredits(
  en: readonly CreditLine[],
  fa: readonly CreditLine[],
  labels: readonly FactLabel[],
): PairedCredits {
  const byEn = new Map(labels.map(label => [matchKey(label.labelEn), label]));
  const byFa = new Map(labels.map(label => [matchKey(label.labelFa), label]));

  const errors: string[] = [];
  const order: number[] = [];
  const found = new Map<number, { label: FactLabel; en: string[]; fa: string[] }>();

  const take = (line: CreditLine, side: 'en' | 'fa') => {
    const label = (side === 'en' ? byEn : byFa).get(matchKey(line.label));
    if (!label) {
      errors.push(
        `Unknown ${side === 'en' ? 'English' : 'Persian'} fact label "${line.label}". ` +
          'Add it under Fact labels in the dashboard (both languages), then run again.',
      );
      return;
    }
    let entry = found.get(label.id);
    if (!entry) {
      entry = { label, en: [], fa: [] };
      found.set(label.id, entry);
      order.push(label.id);
    }
    entry[side].push(line.value.trim());
  };

  // English first, so the rows follow the English sheet; a Persian-only label lands after.
  for (const line of en) take(line, 'en');
  for (const line of fa) take(line, 'fa');

  const rows: CreditRow[] = [];
  for (const id of order) {
    const { label, en: valuesEn, fa: valuesFa } = found.get(id)!;
    if (valuesEn.length === 0) {
      errors.push(
        `"${label.labelFa}" has no English line. Add "${label.labelEn}: …" to the sheet.`,
      );
      continue;
    }
    if (valuesFa.length === 0) {
      errors.push(
        `"${label.labelEn}" has no Persian line. Add "${label.labelFa}: …" to the sheet.`,
      );
      continue;
    }
    rows.push({ labelId: id, valueEn: valuesEn.join(', '), valueFa: valuesFa.join('، ') });
  }

  return { rows, errors };
}
