// src/modules/dashboard/actions/locale-actions.ts
'use server';
/**
 * Set the dashboard's interface language.
 *
 * NO SESSION CHECK, deliberately. The sign-in page has the switch too, and it is shown to
 * someone who is not signed in yet. What this writes is a preference cookie on the caller's
 * OWN browser that only chooses between two catalogs, so an anonymous call can do nothing
 * with it that the caller could not do by editing their own cookies.
 *
 * Writing a cookie in a Server Action re-renders the current route, so the page comes back
 * in the new language with no client code and no reload. It is posted by a native form, so
 * it works before hydration, like the sign-out control beside it.
 */
import { cookies } from 'next/headers';
import { isLocale } from '@/common/i18n/routing';
import { DASHBOARD_LOCALE_COOKIE, DASHBOARD_LOCALE_MAX_AGE } from '../i18n/locale-cookie';

export async function setDashboardLocaleAction(formData: FormData): Promise<void> {
  const locale = formData.get('locale');
  // An unknown value is ignored rather than refused: there is no form to show an error on,
  // and the page simply stays in the language it was in.
  if (!isLocale(locale)) return;

  (await cookies()).set({
    name: DASHBOARD_LOCALE_COOKIE,
    value: locale,
    path: '/dashboard',
    sameSite: 'lax',
    httpOnly: true,
    maxAge: DASHBOARD_LOCALE_MAX_AGE,
  });
}
