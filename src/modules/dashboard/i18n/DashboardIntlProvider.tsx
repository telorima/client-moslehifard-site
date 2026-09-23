// src/modules/dashboard/i18n/DashboardIntlProvider.tsx
'use client';
/**
 * The dashboard's language, for everything under it that runs in the browser.
 *
 * Mounted by the `(shell)` layout and by the sign-in page, which both read the locale from
 * the cookie on the server (`./server`) and hand it down. It does four things:
 *
 *  1. Renders the wrapper that carries `lang` and `dir` for the first paint, and the
 *     `data-dashboard-locale` hook `globals.css` uses to switch to the Persian font stack.
 *  2. Mirrors `lang` and `dir` onto `<html>`. The dashboard's root layout cannot read the
 *     cookie itself: under Cache Components a request read in a ROOT layout has no
 *     Suspense boundary above it. The wrapper already paints correctly; this is for what
 *     renders OUTSIDE it — a dialog, a select's popover — which portals into `<body>`.
 *  3. Tells Radix the direction, so a select's arrow keys and a menu's alignment follow it.
 *  4. Hands `tr` to the design system's `UiTextProvider`, so a field's Zod message and a
 *     label's "(required)" are translated where they render.
 */
import * as React from 'react';
import { Direction } from 'radix-ui';
import { UiTextProvider } from '@/common/components/ds';
import { cn } from '@/common/lib/utils';
import { createDashboardIntl, type DashboardIntl, type DashboardLocale } from './translate';

const DashboardIntlContext = React.createContext<DashboardIntl>(createDashboardIntl('en'));

export interface DashboardIntlProviderProps {
  locale: DashboardLocale;
  className?: string;
  children: React.ReactNode;
}

export function DashboardIntlProvider({ locale, className, children }: DashboardIntlProviderProps) {
  const intl = React.useMemo(() => createDashboardIntl(locale), [locale]);
  const dir = intl.isRTL ? 'rtl' : 'ltr';

  React.useLayoutEffect(() => {
    const root = document.documentElement;
    root.lang = locale;
    root.dir = dir;
    // The font and tracking rules in `globals.css` key on this attribute, so a portalled
    // dialog gets them too.
    root.dataset.dashboardLocale = locale;
  }, [locale, dir]);

  const translate = React.useCallback((text: string) => intl.tr(text), [intl]);

  return (
    <DashboardIntlContext.Provider value={intl}>
      <Direction.Provider dir={dir}>
        <UiTextProvider translate={translate}>
          <div
            lang={locale}
            dir={dir}
            data-dashboard-locale={locale}
            className={cn('font-sans', className)}
          >
            {children}
          </div>
        </UiTextProvider>
      </Direction.Provider>
    </DashboardIntlContext.Provider>
  );
}

/** The dashboard's translator, in a Client Component. English outside a provider. */
export function useDashboardIntl(): DashboardIntl {
  return React.useContext(DashboardIntlContext);
}
