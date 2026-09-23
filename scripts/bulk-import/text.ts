// scripts/bulk-import/text.ts
/**
 * Small text helpers shared by the spec parser and the payload builders.
 */

const PERSIAN_DIGITS = '۰۱۲۳۴۵۶۷۸۹';
const ARABIC_DIGITS = '٠١٢٣٤٥٦٧٨٩';

/** `۱۴۰۴` / `١٤٠٤` -> `1404`. Also maps the Arabic decimal and thousands separators. */
export function toLatinDigits(text: string): string {
  return text
    .replace(/[۰-۹]/g, d => String(PERSIAN_DIGITS.indexOf(d)))
    .replace(/[٠-٩]/g, d => String(ARABIC_DIGITS.indexOf(d)))
    .replace(/٫/g, '.')
    .replace(/٬/g, ',');
}

/** `1` -> `۱`, for Persian alt text. */
export function toPersianDigits(text: string | number): string {
  return String(text).replace(/\d/g, d => PERSIAN_DIGITS[Number(d)] ?? d);
}

/**
 * A MATCHING key, never a stored value: Arabic yeh/kaf folded to Persian, ZWNJ and every
 * run of whitespace/punctuation collapsed to one space, lowercased. `ساخته‌شده`,
 * `ساخته شده` and `ساخته  شده` all compare equal.
 */
export function matchKey(text: string): string {
  return toLatinDigits(text)
    .normalize('NFKC')
    .replace(/ي/g, 'ی')
    .replace(/ى/g, 'ی')
    .replace(/ك/g, 'ک')
    .replace(/ة/g, 'ه')
    .replace(/[\u064B-\u065F\u0670]/g, '') // harakat
    .replace(/\u0640/g, '') // kashida, the stretching tatweel: کانـسپت
    .replace(/[\u200c\u200d\u200e\u200f\u00a0\ufeff]/g, ' ')
    .replace(/[\s\-_.,،:؛;()[\]/\\]+/g, ' ')
    .trim()
    .toLowerCase();
}

/** Whether the text is written in Persian/Arabic script rather than Latin. */
export function isPersian(text: string): boolean {
  const persian = (text.match(/[؀-ۿ]/g) ?? []).length;
  const latin = (text.match(/[A-Za-z]/g) ?? []).length;
  return persian > latin;
}

/** `Leyli Residence` -> `leyli-residence`, matching `PROJECT_SLUG_PATTERN`. */
export function slugify(text: string): string {
  return text
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

/** Numeric-aware filename order, so `plan-2` sorts before `plan-10`. */
export function naturalCompare(a: string, b: string): number {
  return a.localeCompare(b, 'en', { numeric: true, sensitivity: 'base' });
}
