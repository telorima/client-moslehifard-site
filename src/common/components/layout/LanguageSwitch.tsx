// src/common/components/layout/LanguageSwitch.tsx
'use client';
/**
 * EN / فا — and, since prompt 8, the last control in the masthead row.
 *
 * On the static site this was a pair of buttons that mutated a module-level `lang`,
 * re-rendered every panel and lazily imported ~60KB of Persian content
 * (`legacy/js/main.js:59`). Here it is two LINKS, because the locale is a URL segment: the
 * other language is the same route under the other prefix, so switching is a navigation
 * and the Persian page is a separately cached, separately crawlable document rather than a
 * client-side re-render.
 *
 * That is why `prefetchFa`, `loadFa` and `onLang` have no successor (AGENTS.md).
 *
 * BOTH APIS HERE ARE next-intl's, and that is what retired prompt 4's `switchLocale`.
 * `usePathname` returns the path WITHOUT the locale prefix, and `<Link locale={…}>`
 * re-applies the prefix for the locale being switched TO — so the swap is expressed once,
 * in `@/common/i18n/routing`, instead of by a second string-splitting helper that has to
 * be kept in step with the middleware's idea of a URL.
 *
 * `aria-current="true"` rather than the legacy `aria-pressed`: these are links, and a link
 * that is the current page announces itself as such.
 *
 * ═══ A TAB SWITCH SINCE PROMPT 16, BUILT FROM `ds/TabSwitch` ═════════════════════
 * It was two bare words with a slash between them, coloured by the ported `.lang` rules.
 * It is now the design system's segmented switch: a hairline track with the current
 * language FILLED, so which one you are reading is visible at a glance rather than by a
 * change of text colour. The links, the hrefs and `aria-current` are exactly what they
 * were; only the look moved — out of ported CSS and into `variants/tab-switch.ts`, per the
 * architecture's "style lives in variants" rule.
 *
 * The `.lang*` classes are therefore gone from the markup. The ported rules that styled
 * them are still in `i18n.css` and stay there byte-identical (that file may not be edited
 * outside its written block), matching nothing — which is also why the switch no longer
 * carries `.lang` at all: those rules are UNLAYERED, and an unlayered `gap: 0.5em` would
 * silently beat the track's utilities.
 *
 * IT SITS AT THE END OF THE MASTHEAD ROW IN BOTH LANGUAGES, and nothing here says which
 * end that is. `.masthead` is a flex row and the document carries `dir`, so "last child"
 * resolves to the right edge in English and the left edge in Persian on its own — which is
 * why the closer this replaced needed `[dir="rtl"] .closer { right: auto; left: 0 }` and
 * this does not: the closer was absolutely positioned against a physical edge.
 *
 * QUERY STRINGS ARE NOT PRESERVED across the switch. Reading them would mean
 * `useSearchParams`, which forces a Suspense boundary onto every consumer of this
 * component — and it sits in the masthead, so that is every route in the site.
 */
import { TabSwitch, TabSwitchItem } from '@/common/components/ds';
import { localeValues, type Locale } from '@/common/schemas/locale';
import { Link, usePathname } from '@/common/i18n/navigation';

const LABEL: Record<Locale, string> = { en: 'EN', fa: 'فا' };

export interface LanguageSwitchProps {
  current: Locale;
  /** `t('ui.language')` — the group's accessible name, passed in from the server. */
  label: string;
  /** Where the caller places it — the masthead pushes it to the end of its row. */
  className?: string;
}

export function LanguageSwitch({ current, label, className }: LanguageSwitchProps) {
  const pathname = usePathname();

  return (
    <TabSwitch aria-label={label} className={className}>
      {localeValues.map(locale => (
        <TabSwitchItem key={locale} asChild active={locale === current}>
          <Link className="magnet" href={pathname} locale={locale} hrefLang={locale} lang={locale}>
            {LABEL[locale]}
          </Link>
        </TabSwitchItem>
      ))}
    </TabSwitch>
  );
}
