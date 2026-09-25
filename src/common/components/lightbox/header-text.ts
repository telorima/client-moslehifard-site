// src/common/components/lightbox/header-text.ts
/**
 * The viewer's header line: "2 of 13 - Sarv Residence - design 3" (prompt 22, the owner's
 * item 10). Counter, record title, image title, each only when it exists, joined by " - ".
 *
 *  - COUNTER: "{n} {of} {total}", only with more than one photograph (no "1 of 1"). `of` is
 *    the catalogs' `lightbox.of`; the digits are Persian on /fa, shaped by `faDigits`, the
 *    same transform the site's `num()` uses.
 *  - RECORD TITLE: the title a detail page registered with `LightboxAside`. Only project,
 *    design and media detail pages register one, so studio, about, contact and the
 *    dashboard have none.
 *  - IMAGE TITLE: the photograph's `alt`, the only per-image text the schema has. Three
 *    cases leave it out or cut it down:
 *     · an alt that is only digits ("1", "۱"): a number is not a title, and many live alts
 *       are exactly that (AGENTS.md 16.2);
 *     · an alt equal to the record title, which would print it twice;
 *     · an alt that STARTS with the record title and a separator. The live alts read
 *       "Sarv Residence — design 3", so the header shows "design 3" after the record title
 *       instead of the record title twice. Decided when prompt 22 ran, whose text had
 *       assumed the alt was "design 3" (AGENTS.md, prompt 22). Nothing stored changes, and
 *       the page's own `alt` stays the whole sentence.
 */
import { faDigits } from '@/common/i18n/digits';

/** What sits between the segments. */
export const HEADER_JOINER = ' - ';

/** Latin and Persian digits, and the space between them. Nothing else. */
const ONLY_DIGITS = /^[\s0-9۰-۹]+$/;
/** A separator after the record title at the start of an alt: an em or en dash, a hyphen, a colon or a bar. */
const AFTER_TITLE = /^\s*[—–\-:|]\s*/;

export interface HeaderTextInput {
  /** Zero-based, as the carousel reports it. */
  index: number;
  total: number;
  /** The word between the two numbers: `lightbox.of`. */
  of: string;
  /** `fa` shapes the counter with Persian digits. */
  locale?: string;
  recordTitle?: string | null;
  alt?: string | null;
}

/** The photograph's own title, or `null` when its alt has nothing to add to the header. */
export function imageTitle(
  alt: string | null | undefined,
  recordTitle?: string | null,
): string | null {
  let text = alt?.trim() ?? '';
  const record = recordTitle?.trim();
  if (record) {
    if (text === record) return null;
    if (text.startsWith(record)) {
      const rest = text.slice(record.length);
      // Only a SEPARATOR after the title cuts it: "Sarv Residence Garden" is its own title.
      if (AFTER_TITLE.test(rest)) text = rest.replace(AFTER_TITLE, '').trim();
    }
  }
  if (!text || ONLY_DIGITS.test(text)) return null;
  return text;
}

export function headerText({
  index,
  total,
  of,
  locale,
  recordTitle,
  alt,
}: HeaderTextInput): string {
  const digits = (value: number) => (locale === 'fa' ? faDigits(value) : String(value));
  const segments: string[] = [];
  if (total > 1) segments.push(`${digits(index + 1)} ${of} ${digits(total)}`);
  const record = recordTitle?.trim();
  if (record) segments.push(record);
  const image = imageTitle(alt, record);
  if (image) segments.push(image);
  return segments.join(HEADER_JOINER);
}
