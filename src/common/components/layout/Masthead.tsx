// src/common/components/layout/Masthead.tsx
/**
 * Wordmark, mark stepper, theme switch, language switch.
 *
 * A Server Component. Three of its four children are `'use client'` leaves and each is a
 * leaf for a specific reason: `MarkStepper` measures a box, `ThemeSwitch` reads and writes
 * the theme, `LanguageSwitch` reads the pathname. Nothing else here needs the browser, so
 * nothing else is shipped to it.
 *
 * Ported from `legacy/index.html:82`.
 *
 * THE CLOSER IS GONE, AND THE LANGUAGE SWITCH STANDS IN ITS PLACE (prompt 8). The X button
 * meant "leave this section", which every route already offers three other ways: the
 * wordmark links home, the browser's Back button does what `router.back()` did, and Escape
 * still closes an open section — `createShell`'s own `keydown` handler in
 * `common/lib/motion/shell.ts` binds that, so the behaviour did not live in the button.
 * Nothing replaces the closer; the switch simply moves into the end of the row, which is
 * where the reader's eye already went for it.
 */
import type { Locale } from '@/common/schemas/locale';
import { getIntl } from '@/common/i18n';
import { localeHref } from '@/common/i18n/navigation';
import { LanguageSwitch } from './LanguageSwitch';
import { MarkStepper } from './MarkStepper';
import { ThemeSwitch } from './ThemeSwitch';
import { Wordmark } from './Wordmark';

export interface MastheadProps {
  locale: Locale;
}

export function Masthead({ locale }: MastheadProps) {
  const { t, isRTL } = getIntl(locale);
  const brand = t('brand.name');

  return (
    <header className="masthead">
      {/*
        A real link to the index, not the legacy `href="#"` that a script intercepted.
        Middle-click, open-in-new-tab and a crawler all work now, and with JavaScript off
        it is the way back from a section.
      */}
      <Wordmark
        className="wordmark magnet"
        href={localeHref(locale)}
        id="home"
        label={`${brand} — ${t('ui.home')}`}
        name={brand}
        priority
      />

      <MarkStepper isRTL={isRTL} />

      {/*
        The two switches end the row, where the closer used to be. Which physical edge that
        is comes from the document's `dir`, not from a class — `.masthead` is a flex row and
        `ms-auto` / `ms-2` are LOGICAL margins, so the pair sits at the right in English and
        at the left in Persian with no RTL rule, the language switch outermost in both.
        (Until prompt 16 that margin was `.masthead .lang` in `i18n.css`; the switch no
        longer carries `.lang`.) The closer needed a mirrored `[dir="rtl"]` override
        precisely because it was absolutely positioned against `right: 0`; that rule is
        gone with it.

        One wrapper since prompt 41, `.masthead__switches`, so the pair is one box: the
        front page spaces it as the mock does (`home.css`), and the visual comparison
        measures it as one component. It carries the `ms-auto` the theme switch had.
      */}
      <div className="masthead__switches ms-auto flex items-center">
        <ThemeSwitch
          label={t('ui.theme')}
          labels={{ toLight: t('ui.themeToLight'), toDark: t('ui.themeToDark') }}
        />
        <LanguageSwitch
          current={locale}
          names={{ en: t('ui.langEn'), fa: t('ui.langFa') }}
          className="ms-2"
        />
      </div>
    </header>
  );
}
