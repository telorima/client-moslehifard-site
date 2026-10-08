// scripts/bulk-import/taxonomy.ts
/**
 * Resolves what a spec sheet SAYS ("در حال ساخت", "Residential, Office") to the term VALUES
 * the database stores ("Under Construction", ["Residential", "Office"]).
 *
 * A label is compared through `matchKey` against each live term's value and both of its
 * labels, so any spelling the dashboard shows resolves. `SYNONYMS` covers the wording that
 * differs from the dashboard's labels — the sample sheet says "در حال ساخت" where the term's
 * Persian label is "در دست ساخت". Add a group here when a sheet uses a new phrasing.
 */
import type { FilterAxis, TaxonomyTerm } from './api-client';
import { matchKey } from './text';

const SYNONYMS: readonly (readonly string[])[] = [
  [
    'under construction',
    'in construction',
    'in progress',
    'ongoing',
    'در دست ساخت',
    'در حال ساخت',
    'در دست اجرا',
    'در حال اجرا',
    'در حال احداث',
    'در دست احداث',
  ],
  [
    'completed',
    'complete',
    'built',
    'finished',
    'ساخته شده',
    'اجرا شده',
    'تکمیل شده',
    'پایان یافته',
    'تمام شده',
    'به اتمام رسیده',
    'کامل شده',
    'بهره برداری شده',
  ],
  [
    'concept',
    'conceptual',
    'unbuilt',
    'competition',
    'طرح مفهومی',
    'مفهومی',
    'کانسپت',
    'ایده',
    'مسابقه',
  ],
  ['small', 'کوچک'],
  ['medium', 'متوسط', 'میانه'],
  ['large', 'بزرگ'],
  ['interior design', 'interior', 'طراحی داخلی', 'داخلی'],
  ['hospitality', 'hotel', 'restaurant', 'اقامتی و پذیرایی', 'اقامتی', 'پذیرایی', 'هتل', 'رستوران'],
  ['office', 'administrative', 'اداری'],
];

/**
 * Spaces are ignored when comparing, so "تمامشده" (typed without the space or half-space)
 * still matches "تمام شده". No two labels differ only by spacing, so nothing is conflated.
 */
const loose = (text: string) => matchKey(text).replace(/ /g, '');

function candidates(raw: string): string[] {
  const key = loose(raw);
  const group = SYNONYMS.find(spellings => spellings.some(s => loose(s) === key));
  return group ? [key, ...group.map(loose)] : [key];
}

/** One label -> one term value, or `null` when nothing on the axis matches. */
export function resolveTerm(
  terms: readonly TaxonomyTerm[],
  axis: string,
  raw: string,
): string | null {
  const onAxis = terms.filter(term => term.axis === axis);
  for (const candidate of candidates(raw)) {
    const hit = onAxis.find(term =>
      [term.value, term.labelEn, term.labelFa].some(label => loose(label) === candidate),
    );
    if (hit) return hit.value;
  }
  return null;
}

/**
 * A multi-valued field ("Residential, Office" / "مسکونی، اداری") -> term values, plus the
 * pieces that resolved to nothing. The whole string is tried first, so a label that itself
 * contains "و" ("اقامتی و پذیرایی") is not split apart.
 */
export function resolveTerms(
  terms: readonly TaxonomyTerm[],
  axis: string,
  raw: string,
): { values: string[]; unknown: string[] } {
  const values = new Set<string>();
  const unknown: string[] = [];

  const whole = resolveTerm(terms, axis, raw);
  if (whole) return { values: [whole], unknown };

  for (const piece of raw
    .split(/[,،;/|+&]| and /i)
    .map(s => s.trim())
    .filter(Boolean)) {
    const hit = resolveTerm(terms, axis, piece);
    if (hit) {
      values.add(hit);
      continue;
    }
    const parts = piece
      .split(/\sو\s/)
      .map(s => s.trim())
      .filter(Boolean);
    const hits = parts.map(part => resolveTerm(terms, axis, part));
    if (parts.length > 1 && hits.every(Boolean)) hits.forEach(h => values.add(h as string));
    else unknown.push(piece);
  }
  return { values: [...values], unknown };
}

/** "Residential | Villa | …" — for an error message naming what WOULD have matched. */
export function describeAxis(terms: readonly TaxonomyTerm[], axis: string): string {
  return terms
    .filter(term => term.axis === axis)
    .map(term => `${term.value} (${term.labelFa})`)
    .join(', ');
}

/**
 * The terms the database is seeded with. Used ONLY by `--dry-run` when it cannot sign in,
 * so a sheet can be previewed before the server is reachable. A real import always
 * resolves against the live terms.
 */
export const SEEDED_TERMS: readonly TaxonomyTerm[] = [
  ...[
    ['Residential', 'مسکونی'],
    ['Villa', 'ویلا'],
    ['Office', 'اداری'],
    ['Hospitality', 'اقامتی و پذیرایی'],
    ['Commercial', 'تجاری'],
    ['Complex', 'مجتمع'],
    ['Interior Design', 'طراحی داخلی'],
    ['Renovation', 'بازسازی'],
    ['Public', 'عمومی'],
    ['Urban Design', 'طراحی شهری'],
    ['Industrial', 'صنعتی'],
  ].map(([value, labelFa]) => ({
    axis: 'type',
    value: value!,
    labelEn: value!,
    labelFa: labelFa!,
  })),
  ...[
    ['Completed', 'ساخته‌شده'],
    ['Under Construction', 'در دست ساخت'],
    ['Concept', 'طرح مفهومی'],
  ].map(([value, labelFa]) => ({
    axis: 'status',
    value: value!,
    labelEn: value!,
    labelFa: labelFa!,
  })),
  ...[
    ['Small', 'کوچک'],
    ['Medium', 'متوسط'],
    ['Large', 'بزرگ'],
  ].map(([value, labelFa]) => ({
    axis: 'scale',
    value: value!,
    labelEn: value!,
    labelFa: labelFa!,
  })),
];

/**
 * The project axes migration `0008` seeds (prompt 24). Used ONLY by `--dry-run` when it
 * cannot sign in, like `SEEDED_TERMS`; a real import reads `/api/filter-axes`.
 */
export const SEEDED_AXES: readonly FilterAxis[] = [
  { key: 'type', labelEn: 'Type', labelFa: 'نوع', kind: 'multi', required: true, visible: true },
  {
    key: 'status',
    labelEn: 'Status',
    labelFa: 'وضعیت',
    kind: 'single',
    required: true,
    visible: true,
  },
  {
    key: 'scale',
    labelEn: 'Scale',
    labelFa: 'مقیاس',
    kind: 'single',
    required: true,
    visible: true,
  },
  { key: 'year', labelEn: 'Year', labelFa: 'سال', kind: 'year', required: true, visible: true },
];
