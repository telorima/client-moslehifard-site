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
import Image from 'next/image';
import Link from 'next/link';
import type { Locale } from '@/common/schemas/locale';
import { getIntl } from '@/common/i18n';
import { localeHref } from '@/common/i18n/navigation';
import { LanguageSwitch } from './LanguageSwitch';
import { MarkStepper } from './MarkStepper';
import { ThemeSwitch } from './ThemeSwitch';

/**
 * The logo tile in each ink. The file names have a space in them, so the URLs spell it
 * encoded. `-3` is a white "M" on a black tile, for the dark theme; `-2` is the same mark
 * and the same 313px tile with the "M" knocked out to transparent, for the light theme.
 */
const LOGO_ON_DARK = { src: '/assets/Moslehi%20LOGO-3.png', width: 457, height: 468 };
const LOGO_ON_LIGHT = { src: '/assets/Moslehi%20LOGO-2.png', width: 454, height: 495 };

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
      <Link
        className="wordmark magnet"
        href={localeHref(locale)}
        id="home"
        aria-label={`${brand} — ${t('ui.home')}`}
      >
        {/*
          The brand book's own logo tile, served as the file is: no recolouring, no mask, no
          optimizer re-encode. BOTH inks are in the HTML and CSS shows one per theme
          (`route.css`, keyed on `html[data-theme="light"]`): the theme is decided by the
          head script before first paint, so a CSS switch is right from the first frame,
          where a JavaScript swap would flash the wrong logo. `-3` (white "M" on a black
          square) is the one asset drawn light-on-dark; `-2` is the same tile in dark ink.
          Each file has its own transparent margin, so each span crops its own (see
          `route.css`). Their own class, not `.wordmark__glyph`: that one rotates when a
          column opens and mirrors in Persian, neither of which a logo may do.
        */}
        <span className="wordmark__logo wordmark__logo--on-dark" aria-hidden="true">
          <Image {...LOGO_ON_DARK} alt="" unoptimized priority />
        </span>
        <span className="wordmark__logo wordmark__logo--on-light" aria-hidden="true">
          <Image {...LOGO_ON_LIGHT} alt="" unoptimized priority />
        </span>
        <span>{brand}</span>
      </Link>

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
      */}
      <ThemeSwitch
        label={t('ui.theme')}
        labels={{ toLight: t('ui.themeToLight'), toDark: t('ui.themeToDark') }}
        className="ms-auto"
      />
      <LanguageSwitch
        current={locale}
        names={{ en: t('ui.langEn'), fa: t('ui.langFa') }}
        className="ms-2"
      />
    </header>
  );
}
