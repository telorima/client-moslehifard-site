// src/modules/dashboard/i18n/server.ts
/**
 * The dashboard's language, on the server: read from a cookie.
 *
 * A COOKIE HERE, ALTHOUGH THE PUBLIC SITE REFUSES ONE (`@/common/i18n/routing`). The
 * site keeps its language in the URL because its pages are shared and crawled, and a link
 * must carry the language it was sent in. The dashboard is neither: it is private, has one
 * user, and a per-browser preference is exactly the memory it needs. A URL segment would
 * split one tool into `/en/dashboard` and `/fa/dashboard`, which is the thing its root
 * layout was built to avoid.
 *
 * Every read here is request-scoped, which the dashboard already is: each screen checks
 * the session cookie before it renders.
 */
import 'server-only';
import { cache } from 'react';
import { cookies } from 'next/headers';
import { isLocale } from '@/common/i18n/routing';
import { DASHBOARD_LOCALE_COOKIE } from './locale-cookie';
import { createDashboardIntl, type DashboardIntl, type DashboardLocale } from './translate';

/** English until the user picks Persian: it is what the dashboard was before. */
export const DEFAULT_DASHBOARD_LOCALE: DashboardLocale = 'en';

/** Memoised per request, so a page, its metadata and its layout read the cookie once. */
export const getDashboardLocale = cache(async (): Promise<DashboardLocale> => {
  const value = (await cookies()).get(DASHBOARD_LOCALE_COOKIE)?.value;
  return isLocale(value) ? value : DEFAULT_DASHBOARD_LOCALE;
});

export async function getDashboardIntl(): Promise<DashboardIntl> {
  return createDashboardIntl(await getDashboardLocale());
}
