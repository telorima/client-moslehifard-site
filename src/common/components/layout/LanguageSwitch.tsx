// src/common/components/layout/LanguageSwitch.tsx
'use client';
/**
 * FA / EN — and, since prompt 8, the last control in the masthead row.
 *
 * On the static site this was a pair of buttons that mutated a module-level `lang`,
 * re-rendered every panel and lazily imported ~60KB of Persian content
 * (`legacy/js/main.js:59`). Here it is a LINK, because the locale is a URL segment: the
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
 * ═══ ONE LINK SINCE PROMPT 20, NAMING THE LANGUAGE IT GOES TO ═════════════════════
 * It was a `ds/TabSwitch` of two segments, EN filled on `/en` and فا filled on `/fa`, since
 * prompt 16. The owner asked for a single button instead, the same shape the theme switch
 * now has: it names the OTHER language rather than announcing the current one. The visible
 * text is always Latin — "FA" on an English page, "EN" on a Persian one, exactly as the
 * owner wrote it — and the accessible name is the target language's own name, in its own
 * script: `ui.langFa` ("فارسی") or `ui.langEn` ("English"), both already in the catalogs
 * and, until now, unused. `hrefLang` and `lang` are the target locale, as they were.
 *
 * IT SITS AT THE END OF THE MASTHEAD ROW IN BOTH LANGUAGES, and nothing here says which
 * end that is. `.masthead` is a flex row and the document carries `dir`, so "last child"
 * resolves to the right edge in English and the left edge in Persian on its own — which is
 * why the closer this replaced needed `[dir="rtl"] .closer { right: auto; left: 0 }` and
 * this does not: the closer was absolutely positioned against a physical edge.
 *
 * ═══ THE BOX IS A `<span>`, NOT UTILITIES ON THE `<a>` ═════════════════════════════
 * `variants/masthead-switch.ts` has the full argument: the ported `base.css` sets
 * `a { color: inherit }` UNLAYERED, which beats Tailwind's `text-*` utilities on the anchor
 * itself, so the border, the size and the colour are painted on a wrapping span and the
 * link inherits the colour through that very rule. It is the same box the theme button
 * uses, so the two read as one pair.
 *
 * ═══ "EN / FA" ON THE FRONT PAGE (prompt 41) ═════════════════════════════════════
 * On the index, which sits on the photograph since prompt 41, the owner's mock reads
 * "EN / FA": both codes, the current one dimmed. It is still this ONE link to the other
 * locale, with the same `href`, `hrefLang`, `lang` and accessible name. Both texts are in the
 * HTML and `home.css` shows one, keyed on `.stage:not(.is-open)` — the both-in-the-HTML
 * pattern `ThemeSwitch` uses for its icons — so the server markup is right before hydration
 * and a section route keeps the single code. The pair is `dir="ltr"`: it reads "EN / FA" on
 * the Persian page too. The viewer rail's copy (prompt 33) is outside `.stage` and keeps the
 * single code.
 *
 * QUERY STRINGS ARE NOT PRESERVED across the switch. Reading them would mean
 * `useSearchParams`, which forces a Suspense boundary onto every consumer of this
 * component — and it sits in the masthead, so that is every route in the site.
 */
import { Fragment } from 'react';
import {
  mastheadSwitchControlVariants,
  mastheadSwitchVariants,
  type MastheadSwitchSurface,
} from '@/common/components/variants/masthead-switch';
import { localeValues, type Locale } from '@/common/schemas/locale';
import { Link, usePathname } from '@/common/i18n/navigation';
import { cn } from '@/common/lib/utils';

/** The visible text, always Latin, keyed by the TARGET locale — the owner's own spelling. */
const LABEL: Record<Locale, string> = { en: 'EN', fa: 'FA' };

export interface LanguageSwitchProps {
  current: Locale;
  /** The target language's own name in its own script — `ui.langEn` / `ui.langFa`. */
  names: Record<Locale, string>;
  /** Where the caller places it — the masthead pushes it to the end of its row. */
  className?: string;
  /**
   * `chip` (the default) is the masthead's raised square; `plain` (prompt 37) is the viewer
   * rail's copy, bare like the rail's icons. See `variants/masthead-switch.ts`.
   */
  surface?: MastheadSwitchSurface;
}

export function LanguageSwitch({ current, names, className, surface }: LanguageSwitchProps) {
  const pathname = usePathname();
  // `localeValues` is the two-entry `['en', 'fa']`; the target is simply "not this one".
  const target = localeValues.find(locale => locale !== current) ?? current;

  return (
    <span className={cn(mastheadSwitchVariants({ surface }), 'lang-switch', className)}>
      <Link
        className={cn(mastheadSwitchControlVariants(), 'magnet')}
        href={pathname}
        locale={target}
        hrefLang={target}
        lang={target}
        aria-label={names[target]}
      >
        <span className="lang-switch__single">{LABEL[target]}</span>
        {/* The front page's pair (prompt 41); CSS shows it on the index only. */}
        <span className="lang-switch__pair" dir="ltr">
          {localeValues.map((locale, i) => (
            <Fragment key={locale}>
              {i > 0 && <span className="lang-switch__sep"> / </span>}
              <span
                className="lang-switch__code"
                data-current={locale === current ? '' : undefined}
              >
                {LABEL[locale]}
              </span>
            </Fragment>
          ))}
        </span>
      </Link>
    </span>
  );
}
