// src/app/[locale]/layout.tsx
/**
 * THE root layout — the only one, and it lives under `[locale]` on purpose.
 *
 * `lang`, `dir` and the `is-fa` class are decided by the URL segment, so they are correct
 * in the first byte of the document. The legacy site could not do that: it served one HTML
 * file for both languages and ran a blocking inline script in `<head>` to flip the
 * direction before first paint (`legacy/index.html:29`), because otherwise a Persian
 * visitor watched the entire layout mirror itself after the fact. That script has no
 * successor here — the segment IS the answer, and there is nothing to flip.
 *
 * `is-fa` is not decoration: `i18n.css` keys the Persian tracking collapse on it, because
 * the 0.42em letter-spacing that makes the Latin wordmark work pulls Arabic-script letters
 * apart at their joins.
 *
 * Everything under `/` is nested here, so there is no `app/layout.tsx`. The bare `/` is
 * redirected by `src/proxy.ts` rather than rendered, which is why nothing needs a second
 * root layout.
 */
import type { Metadata, Viewport } from 'next';
import { notFound } from 'next/navigation';
import { NextIntlClientProvider } from 'next-intl';
import { getIntl, MESSAGES } from '@/common/i18n';
import { isLocale } from '@/common/i18n/routing';
import { localeAlternates } from '@/common/i18n/navigation';
import { localeValues } from '@/common/schemas/locale';
import { env } from '@/common/config/env';
import { THEME_SCRIPT } from '@/common/lib/theme';
import { futura, marcellus, morabba, vazirmatn } from '@/common/styles/fonts';
import { Providers } from '../providers';

// `globals.css` stays at `src/app/globals.css`: Tailwind v4 resolves `@source` relative to
// the stylesheet, so moving it would silently change which files the scanner reads.
import '../globals.css';
/**
 * The ported legacy stylesheets, imported ONCE, here, in this order.
 *
 * Order is load-bearing and is the order the static site used: `globals.css` first because
 * every rule in the others reads its custom properties by name, `base` resets,
 * `shell`/`panel`/`chrome` build on it, `route` restates the panel geometry for a real
 * route (the one file here that is NOT a port), and `i18n` LAST so it can override the
 * Latin defaults without a single `!important`. `home` (prompt 41) is the front page on its
 * photograph ~~and `home-cards` the crop rectangles `scripts/cut-home-cards.mjs` generates~~
 * (retired with prompt 42's slices in prompt 43); it is not a port either, and sits after
 * `route`, whose rules it builds on.
 */
import '@/common/styles/base.css';
import '@/common/styles/shell.css';
import '@/common/styles/panel.css';
import '@/common/styles/chrome.css';
import '@/common/styles/route.css';
import '@/common/styles/home.css';
import '@/common/styles/i18n.css';

/**
 * ~~TWO~~ THREE WEBFONTS (prompt 39), all in `common/styles/fonts.ts`. English loads ONE
 * self-hosted face, Futura Bk BT, preloaded, on both locales — it is the whole English design
 * and the Latin face inside Persian pages. ~~Persian loads Morabba (the fourth Persian face;
 * AGENTS.md has the history), `preload: false`, on the Persian document only.~~ Persian loads
 * Vazirmatn for its text and Morabba for the titles of works, both `preload: false`, on the
 * Persian document only. Why each is preloaded or not, and why all three are exposed as
 * variables, is recorded there.
 */

type LayoutProps = {
  children: React.ReactNode;
  params: Promise<{ locale: string }>;
};

/**
 * Both locales, so every page under this layout is a build-time candidate. Two entries is
 * the whole set — this is not a list that grows with the data.
 */
export function generateStaticParams() {
  return localeValues.map(locale => ({ locale }));
}

export const viewport: Viewport = {
  // Both schemes are supported (prompt 17). `globals.css` sets `color-scheme` per theme on
  // `<html>`, so form controls and scrollbars follow the theme the head script chose.
  colorScheme: 'light dark',
  // THE ONE SANCTIONED COLOUR LITERAL OUTSIDE `globals.css`. A viewport export is a meta
  // tag, not CSS, and cannot read a token, so each value MUST EQUAL the canvas token it
  // stands for: `--s-0` in `:root` (dark) and in `html[data-theme="light"]` (light). Change
  // one, change the other. The meta follows the OS, not an explicit choice on the switch.
  themeColor: [
    { media: '(prefers-color-scheme: dark)', color: '#0a0a0a' },
    { media: '(prefers-color-scheme: light)', color: '#f7f7f7' },
  ],
  viewportFit: 'cover',
};

export async function generateMetadata({ params }: LayoutProps): Promise<Metadata> {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  const { t, isRTL } = getIntl(locale);

  const brand = t('brand.name');
  // `legacy/js/main.js:25`, exactly: the index title joins the tagline and the city with
  // the comma of the SCRIPT — U+060C in Persian, U+002C in English.
  const home = `${brand} — ${t('brand.tagline')}${isRTL ? '، ' : ', '}${t('ui.tehran')}`;

  return {
    metadataBase: new URL(env.NEXT_PUBLIC_SITE_URL),
    // One template at the root; every route below exports a bare `title`. A route that
    // spelled out the suffix would drift the day the practice is renamed.
    title: { default: home, template: `%s — ${brand}` },
    description: t('cap.projects'),
    openGraph: { type: 'website', siteName: brand, title: home, locale },
    robots: { index: true, follow: true },
    alternates: localeAlternates(locale),
  };
}

export default async function LocaleLayout({ children, params }: LayoutProps) {
  const { locale } = await params;
  // The segment is an arbitrary string until this line. Validating it HERE means no
  // component below ever receives one that is not a `Locale`.
  if (!isLocale(locale)) notFound();

  const rtl = locale === 'fa';

  return (
    <html
      lang={locale}
      dir={rtl ? 'rtl' : 'ltr'}
      /**
       * ~~THE PERSIAN FONT VARIABLE IS~~ THE TWO PERSIAN FONT VARIABLES ARE (prompt 39) SET
       * ON THE PERSIAN DOCUMENT ONLY — `vazirmatn.variable` (the text) and `morabba.variable`
       * (the titles of works). `next/font` emits the `@font-face` alongside the class it
       * returns, so an English page that never carries ~~`morabba.variable`~~ either never
       * references the family and the browser never fetches a Persian font file it would not
       * render a glyph from. `is-fa` rides along in the same attribute because `i18n.css`
       * keys the Persian tracking collapse on it.
       *
       * `futura.variable` is on BOTH locales: it is the English face, and the Persian stack
       * falls through to it for every Latin run on a Persian page. `marcellus.variable`
       * (prompt 41) is on the ENGLISH document only: it is the English front page's display
       * serif, and the Persian front page keeps its Persian faces.
       */
      className={
        rtl
          ? `${futura.variable} is-fa ${vazirmatn.variable} ${morabba.variable}`
          : `${futura.variable} ${marcellus.variable}`
      }
      /**
       * `data-theme` is written by THEME_SCRIPT below before first paint, from storage or
       * the OS, so the server cannot know it and the client DOM always differs from the
       * payload. This suppresses that one mismatch, on this element only (React's
       * `suppressHydrationWarning` does not reach children).
       */
      suppressHydrationWarning
      // Required in v16 when a stylesheet sets smooth scrolling: v16 stopped force-
      // overriding it during navigations, so without this every route change animates a
      // long scroll instead of jumping to the top.
      data-scroll-behavior="smooth"
    >
      <head>
        {/*
          The theme, applied while `<head>` is parsed, before anything paints — no flash of
          the wrong theme, and no cookie or header read, so every page stays prerendered.
          Inline, so it needs no request; no CSP is configured, so it needs no nonce. See
          `common/lib/theme/theme-script.ts`.
        */}
        <script dangerouslySetInnerHTML={{ __html: THEME_SCRIPT }} />
      </head>
      <body>
        {/*
          `locale` and `messages` are passed EXPLICITLY rather than left to next-intl to
          read from the request config. Both are already in hand here, and letting the
          provider await them would make this layout — the root of all 163 prerendered
          pages — read request scope under Cache Components.

          What needs it is small and specific: `LanguageSwitch` uses next-intl's `Link` and
          `usePathname`, which resolve the current locale from this context. It also means
          the two client leaves that render copy no longer have to import the catalogs into
          the browser bundle to get at them.
        */}
        <NextIntlClientProvider locale={locale} messages={MESSAGES[locale]}>
          <Providers>{children}</Providers>
        </NextIntlClientProvider>
      </body>
    </html>
  );
}
