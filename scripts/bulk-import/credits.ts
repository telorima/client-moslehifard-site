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
 * A label that matches no fact label. It is reported and the folder is not imported; it is
 * imported on a re-run once the owner has added the label in the dashboard. The importer
 * NEVER creates a label — the rule it already follows for taxonomy terms (AGENTS.md, prompt
 * 21, decision ii): a label it made up would have no text in its other language.
 *
 * ~~A label present in only one language~~ stopped the folder too, until prompt 24 (D1): a
 * fact row now needs a label and AT LEAST ONE value, because the owner's sheets really are
 * one-sided (ساخت on sixteen projects, "Construction Developer" on fourteen). Such a line
 * becomes a row with the other side `''`, shown on its one language's page, and the run
 * reports it as a note so the sheet can be completed.
 *
 * Pure: no I/O, so `scripts/move-facts.ts` reuses it for the credits already sitting in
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
  /** The rows found in ONE language only — imported, and worth completing (prompt 24). */
  oneSided: { labelEn: string; labelFa: string; side: 'en' | 'fa' }[];
}

/**
 * The labels the database is seeded with — migration `0005`'s one row and migration `0008`'s
 * thirteen, with the ids a fresh database gives them. Used ONLY by `--dry-run` when it cannot
 * sign in, like `SEEDED_TERMS`: a real import always matches against the live labels, whose
 * ids this cannot know.
 */
export const SEEDED_FACT_LABELS: readonly FactLabel[] = [
  { id: 1, labelEn: 'Lead Architect', labelFa: 'معمار ارشد' },
  { id: 2, labelEn: 'Location', labelFa: 'موقعیت' },
  { id: 3, labelEn: 'Area', labelFa: 'مساحت' },
  { id: 4, labelEn: 'Client', labelFa: 'کارفرما' },
  { id: 5, labelEn: 'Scope', labelFa: 'شرح خدمات' },
  { id: 6, labelEn: 'Materials', labelFa: 'مصالح' },
  { id: 7, labelEn: 'Outlet', labelFa: 'منبع' },
  { id: 8, labelEn: 'Author', labelFa: 'نویسنده' },
  { id: 9, labelEn: 'Presentation Architect', labelFa: 'معمار ارائه' },
  { id: 10, labelEn: 'Design Team', labelFa: 'تیم طراحی' },
  { id: 11, labelEn: 'Construction Developer', labelFa: 'ساخت' },
  { id: 12, labelEn: 'Supervision', labelFa: 'نظارت' },
  { id: 13, labelEn: 'Mechanical Consultant', labelFa: 'تاسیسات مکانیکی' },
  { id: 14, labelEn: 'Structure', labelFa: 'سازه' },
];

/** The live label whose English text matches, loosely — how the importer finds "Location". */
export function labelByEnglish(labels: readonly FactLabel[], english: string): FactLabel | null {
  return labels.find(label => matchKey(label.labelEn) === matchKey(english)) ?? null;
}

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
  const oneSided: PairedCredits['oneSided'] = [];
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
    // One-sided is a row since prompt 24 (D1): the other side is '' and the row shows in its
    // one language. Reported, so the sheet can be completed.
    if (valuesEn.length === 0 || valuesFa.length === 0) {
      oneSided.push({
        labelEn: label.labelEn,
        labelFa: label.labelFa,
        side: valuesEn.length === 0 ? 'fa' : 'en',
      });
    }
    rows.push({ labelId: id, valueEn: valuesEn.join(', '), valueFa: valuesFa.join('، ') });
  }

  return { rows, errors, oneSided };
}
