// scripts/bulk-import/spec.ts
/**
 * Turns the lines of a bilingual spec sheet (the .docx in `مشخصات`) into structured data.
 *
 * The expected shape — the order of the two languages does not matter:
 *
 *     ساختمان مسکونی لیلی          <- a line without a colon: the Persian title
 *     نوع: مسکونی                   <- `label: value`, label in Persian
 *     ...
 *     Leyli Residence              <- the English title
 *     Type: Residential
 *     ...
 *
 * Each line's language is taken from its LABEL (or from the whole line when it has no
 * colon), so the two halves may be in either order or even interleaved. Known labels map to
 * a canonical key (`type`, `status`, `year`, …); anything else — Lead Architect, Design
 * Team, Photographer, … — is kept as a CREDIT under its original label, so nothing on the
 * sheet is silently dropped.
 */
import { isPersian, matchKey } from './text';

export type SpecKey =
  | 'title'
  | 'slug'
  | 'type'
  | 'category'
  | 'status'
  | 'scale'
  | 'year'
  | 'location'
  | 'client'
  | 'area'
  | 'blurb'
  | 'description';

/** Every spelling a label may take, English and Persian. Matched through `matchKey`. */
const LABELS: Record<SpecKey, readonly string[]> = {
  title: ['title', 'name', 'project', 'project name', 'عنوان', 'نام', 'نام پروژه', 'عنوان پروژه'],
  slug: ['slug', 'url', 'نامک'],
  type: ['type', 'types', 'building type', 'use', 'نوع', 'نوع پروژه', 'کاربری'],
  category: ['category', 'categories', 'دسته', 'دسته بندی'],
  status: ['status', 'state', 'وضعیت'],
  scale: ['scale', 'size', 'اندازه', 'مقیاس'],
  year: ['date', 'year', 'تاریخ', 'سال', 'سال ساخت', 'سال طراحی'],
  location: ['location', 'site', 'address', 'محل اجرا', 'محل', 'مکان', 'موقعیت', 'آدرس'],
  client: ['client', 'employer', 'owner', 'کارفرما', 'مالک'],
  area: ['gross floor area', 'area', 'floor area', 'built area', 'gfa', 'زیربنا', 'مساحت', 'متراژ'],
  blurb: ['blurb', 'summary', 'tagline', 'خلاصه', 'چکیده'],
  description: ['description', 'about', 'توضیحات', 'شرح', 'توضیح'],
};

const LABEL_INDEX = new Map<string, SpecKey>(
  (Object.entries(LABELS) as [SpecKey, readonly string[]][]).flatMap(([key, spellings]) =>
    spellings.map(spelling => [matchKey(spelling), key] as const),
  ),
);

export interface SpecSide {
  /** The first colon-less line in this language. */
  title: string;
  fields: Partial<Record<SpecKey, string>>;
  /** Unrecognized `label: value` lines, in order, empty values dropped. */
  credits: { label: string; value: string }[];
  /** Colon-less lines after the title — free prose. */
  prose: string[];
}

export interface SpecSheet {
  en: SpecSide;
  fa: SpecSide;
}

const emptySide = (): SpecSide => ({ title: '', fields: {}, credits: [], prose: [] });

export function parseSpec(lines: readonly string[]): SpecSheet {
  const sheet: SpecSheet = { en: emptySide(), fa: emptySide() };

  for (const raw of lines) {
    const line = raw.replace(/\s+$/u, '').replace(/^\s+/u, '');
    if (line === '') continue;

    const colon = line.search(/[:：]/);
    // A colon inside a URL or a time is not a label separator; a label is short.
    const hasLabel = colon > 0 && colon <= 40;

    if (!hasLabel) {
      const side = isPersian(line) ? sheet.fa : sheet.en;
      if (side.title === '') side.title = line;
      else side.prose.push(line);
      continue;
    }

    const label = line.slice(0, colon).trim();
    const value = line.slice(colon + 1).trim();
    const side = isPersian(label) ? sheet.fa : sheet.en;
    const key = LABEL_INDEX.get(matchKey(label));

    if (key) {
      // The first occurrence wins; a repeated label is appended rather than lost.
      const existing = side.fields[key];
      if (value !== '') side.fields[key] = existing ? `${existing}, ${value}` : value;
    } else if (value !== '') {
      side.credits.push({ label, value });
    }
  }

  return sheet;
}
