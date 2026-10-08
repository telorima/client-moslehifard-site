// src/common/components/layout/Copyright.tsx
/**
 * The footer's copyright line (prompt 36): "© 2026 Moslehi Fard. All rights reserved." /
 * "© ۲۰۲۶ مصلحی فرد. تمامی حقوق محفوظ است." at the inline END of the bar.
 *
 * ─── THE YEAR IS CACHED, NOT DYNAMIC ──────────────────────────────────────────────
 * Under Cache Components a bare `new Date()` in a Server Component, outside a cached scope
 * and outside a `<Suspense>`, fails the prerender — and wrapping it in the clock's
 * `connection()` would make the line request-time on every page for a number that changes
 * once a year. So the year is read inside `'use cache'` with `cacheLife('days')`: it is part
 * of every page's static shell, and the shell is revalidated at most a day after New Year in
 * Tehran. The pages stay exactly as static as they were (`npm run build`'s route table is
 * unchanged); the only cost is that 1 January may show the old year for up to a day.
 *
 * ─── COMPOSED IN CODE ─────────────────────────────────────────────────────────────
 * The catalogs may not hold `{` or `}` (`catalog.test.ts`), so the sentence is assembled
 * here from `brand.name` and `ui.rightsReserved`, with the year shaped by `num()` — Latin on
 * `/en`, Persian on `/fa`, never grouped (`۲۰۲۶`, not `۲٬۰۲۶`).
 */
import { cacheLife } from 'next/cache';
import type { Locale } from '@/common/schemas/locale';
import { getIntl } from '@/common/i18n';
import { tehranYear } from '@/common/i18n/tehran-time';

/** The current Gregorian year in Tehran, cached for a day. */
export async function currentTehranYear(): Promise<number> {
  'use cache';
  cacheLife('days');
  return tehranYear(new Date());
}

export interface CopyrightLineProps {
  locale: Locale;
  year: number;
}

/** The sentence itself, given the year. Synchronous, so it can be rendered on its own. */
export function CopyrightLine({ locale, year }: CopyrightLineProps) {
  const { t, num } = getIntl(locale);
  return (
    <p className="footbar__copy">{`© ${num(year)} ${t('brand.name')}. ${t('ui.rightsReserved')}`}</p>
  );
}

export interface CopyrightProps {
  locale: Locale;
}

export async function Copyright({ locale }: CopyrightProps) {
  return <CopyrightLine locale={locale} year={await currentTehranYear()} />;
}
