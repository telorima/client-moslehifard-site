// scripts/move-facts-plan.ts
/**
 * What `scripts/move-facts.ts` does to ONE project, as a pure function — no database, so
 * `__tests__/move-facts.test.ts` pins every branch (prompt 24).
 *
 * Every project imported before prompt 21 carries its credits as its description, in both
 * languages: `Label: value` segments joined by " · ", with no prose and no line break — true
 * of all 32 in the dev database when prompt 24 was written. This turns that into fact rows:
 *
 *  - each side's LAST paragraph is split into segments; each segment's label is matched
 *    through `pairCredits` (`bulk-import/credits.ts`, the importer's matcher — not a second
 *    one), English against a label's English text, Persian against its Persian text;
 *  - the rows are APPENDED after the project's existing fact rows (migration 0008 prepended
 *    Location, Area and Client, so they stay first);
 *  - both descriptions become `''`.
 *
 * A SEGMENT IN ONE LANGUAGE ONLY STILL BECOMES A ROW, with the other side `''` — unlike
 * `move-credits`, which refused the whole project. The data really is one-sided (ساخت ×16
 * against "Construction Developer" ×14; `adib-apartment` names a different builder in each
 * language), and D1 allows a one-sided row. They are paired by label AS THEY ARE, never
 * reconciled, and every such row is reported.
 *
 * LEFT UNTOUCHED, and reported: a description that is not entirely credit segments (real
 * prose — more than one paragraph, or a paragraph with a segment that is not `Label: value`),
 * and one naming a label no fact label has. Idempotent: a moved project's descriptions are
 * empty, so a second run finds nothing to do.
 */
import {
  pairCredits,
  type CreditLine,
  type CreditRow,
  type FactLabel,
} from './bulk-import/credits';

/** How the importer joined the credits inside a paragraph, and paragraphs inside a text. */
const SEGMENT = ' · ';
const PARAGRAPH = /\n\s*\n/;

/**
 * ONE SHEET TYPO, mapped by hand: the English label "Statue" -> Structure, as prompt 24
 * specified and the owner confirmed. What the dev data actually holds (checked 2026-09-25):
 * ONE project, `dar-al-salam-dormitory`, whose English credits open with "Statue: In
 * Construction" — with no سازه on its Persian side (the only سازه is on another project). It
 * reads more like a typo for "Status", which that project's Status filter already carries.
 * The owner chose the Structure mapping anyway; the row shows on the English page only.
 * Recorded in AGENTS.md, prompt 24. Exactly that string and nothing looser: a real "Statue"
 * label, if the owner ever makes one, is matched as itself once it exists.
 */
const LABEL_TYPOS: Readonly<Record<string, string>> = { Statue: 'Structure' };

export interface MoveFactsProject {
  descriptionEn: string;
  descriptionFa: string;
}

export type MoveFactsPlan =
  | { kind: 'none' }
  | { kind: 'skip'; reasons: string[] }
  | {
      kind: 'move';
      rows: CreditRow[];
      /** The rows found in one language only: "Construction Developer / ساخت (Persian only)". */
      oneSided: string[];
      /** The last paragraph of each side, as it was — for the report. */
      lastEn: string;
      lastFa: string;
    };

/**
 * A paragraph as `Label: value` segments, or `null` when it is not one — a segment without a
 * label, or with an empty value. The colon rule is `spec.ts`'s: the first colon, no further in
 * than 40 characters, because a label is short.
 */
export function creditSegments(paragraph: string): CreditLine[] | null {
  const lines: CreditLine[] = [];
  for (const segment of paragraph.split(SEGMENT)) {
    const colon = segment.search(/[:：]/);
    if (colon <= 0 || colon > 40) return null;
    const label = segment.slice(0, colon).trim();
    const value = segment.slice(colon + 1).trim();
    if (label === '' || value === '') return null;
    lines.push({ label: LABEL_TYPOS[label] ?? label, value });
  }
  return lines.length > 0 ? lines : null;
}

/** One side: `[]` when empty, the segments when it is ONE credit paragraph, else `null`. */
function side(description: string): CreditLine[] | null {
  const text = description.trim();
  if (text === '') return [];
  const paragraphs = text.split(PARAGRAPH);
  // More than one paragraph means prose before the credits: not entirely credit segments.
  if (paragraphs.length > 1) return null;
  return creditSegments(paragraphs[paragraphs.length - 1]!.trim());
}

export function planMoveFacts(
  project: MoveFactsProject,
  labels: readonly FactLabel[],
): MoveFactsPlan {
  const en = side(project.descriptionEn);
  const fa = side(project.descriptionFa);
  if (en !== null && fa !== null && en.length === 0 && fa.length === 0) return { kind: 'none' };

  const reasons: string[] = [];
  if (en === null) reasons.push('the English description is not only credit lines (prose?)');
  if (fa === null) reasons.push('the Persian description is not only credit lines (prose?)');
  if (en === null || fa === null) return { kind: 'skip', reasons };

  const paired = pairCredits(en, fa, labels);
  if (paired.errors.length > 0) return { kind: 'skip', reasons: paired.errors };

  return {
    kind: 'move',
    rows: paired.rows,
    oneSided: paired.oneSided.map(
      row => `${row.labelEn} / ${row.labelFa} (${row.side === 'en' ? 'English' : 'Persian'} only)`,
    ),
    lastEn: project.descriptionEn.trim(),
    lastFa: project.descriptionFa.trim(),
  };
}
