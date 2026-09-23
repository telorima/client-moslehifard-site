// src/modules/dashboard/i18n/translate.ts
/**
 * THE DASHBOARD'S TRANSLATOR. Client-safe and server-safe: no `server-only`, no request
 * scope, no React. Server Components reach it through `getDashboardIntl()` (`./server`),
 * Client Components through `useDashboardIntl()` (`./DashboardIntlProvider`).
 *
 * ─── THE ENGLISH IS THE KEY (gettext style), AND WHY NOT THE SITE'S CATALOGS ─────────
 * The public site keys `@/common/i18n` by path (`t('nav.projects')`). The dashboard does
 * not, for two reasons:
 *
 *  1. Much of what it shows is written by code it does not render: every Zod message in
 *     `../schemas` and `@/common/schemas`, every refusal a Server Action returns. Those
 *     are English strings shared with the server and pinned by tests. Keying the table
 *     by that English lets `tr()` translate them where they are DISPLAYED, with no schema
 *     or action edited.
 *  2. It keeps both dashboard catalogs out of the public site's client bundle. The site's
 *     catalogs ship to the browser with `ContactForm`; hundreds of admin strings would
 *     ride along with them.
 *
 * `__tests__/fa-coverage.test.ts` scans the dashboard's source for every literal
 * `tr('…')` and fails on one with no Persian entry, which is the guarantee a typed key
 * would have given. A string missing at runtime falls back to its English — never to a
 * key, never to a blank.
 *
 * Placeholders are `{name}`, filled from `vars`. Numbers in `vars` are shaped into
 * Persian digits on a Persian screen; digits written in the message itself are not.
 */
import { faDigits } from '@/common/i18n';
import type { Locale } from '@/common/schemas/locale';
import { FA, FA_PATTERNS } from './fa';

export type DashboardLocale = Locale;

export type TrVars = Readonly<Record<string, string | number>>;

export interface DashboardIntl {
  readonly locale: DashboardLocale;
  readonly isRTL: boolean;
  /** Translate an English interface string (a literal or a message from the server). */
  tr: (english: string, vars?: TrVars) => string;
  /** Digits in this locale's numeral system. No grouping — see `@/common/i18n`'s `num`. */
  num: (value: string | number) => string;
  /** Join with the comma of this script — U+060C in Persian, U+002C in English. */
  list: (items: readonly string[]) => string;
  /** A date and time, in the Persian (Solar Hijri) calendar on a Persian screen. */
  dateTime: (date: Date) => string;
}

function lookupFa(english: string): string | null {
  const exact = FA[english];
  if (exact !== undefined) return exact;
  for (const [pattern, replacement] of FA_PATTERNS) {
    const match = pattern.exec(english);
    if (match) return replacement(...match.slice(1));
  }
  return null;
}

export function createDashboardIntl(locale: DashboardLocale): DashboardIntl {
  const isRTL = locale === 'fa';
  const num = (value: string | number) => (isRTL ? faDigits(value) : String(value));

  const fill = (text: string, vars?: TrVars) =>
    vars
      ? text.replace(/\{(\w+)\}/g, (whole, name: string) => {
          const value = vars[name];
          if (value === undefined) return whole;
          return typeof value === 'number' ? num(value) : value;
        })
      : text;

  return {
    locale,
    isRTL,
    num,
    list: items => items.join(isRTL ? '، ' : ', '),
    // Only numbers passed in `vars` are shaped. Digits WRITTEN in a message stay Latin on
    // purpose: they are examples of what to type ("qeytarieh-08-residence", "35.8112"), and
    // the inputs they describe accept Latin digits only.
    tr: (english, vars) => fill(isRTL ? (lookupFa(english) ?? english) : english, vars),
    dateTime: date =>
      new Intl.DateTimeFormat(isRTL ? 'fa-IR' : 'en-US', {
        dateStyle: 'medium',
        timeStyle: 'short',
        timeZone: 'Asia/Tehran',
      }).format(date),
  };
}
