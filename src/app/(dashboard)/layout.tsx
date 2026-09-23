// src/app/(dashboard)/layout.tsx
/**
 * THE DASHBOARD'S ROOT LAYOUT — the app's second one, and deliberately so.
 *
 * ─── WHY IT IS OUTSIDE `[locale]` ─────────────────────────────────────────────────
 * The public site is bilingual and the locale is a URL segment, so `app/[locale]/layout.tsx`
 * is the root layout for everything under it. The dashboard is not part of that: it is an
 * admin tool with one user, and putting it under `[locale]` would create
 * `/en/dashboard` and `/fa/dashboard` — two URLs, two caches and two sets of chrome for one
 * tool that has exactly one user.
 *
 * A top-level route group with no `app/layout.tsx` above it is how the App Router spells
 * "two independent document trees", which is precisely what these are. `src/proxy.ts` gates
 * `/dashboard` before its locale leg ever runs, so nothing here is ever locale-prefixed.
 *
 * ─── THE INTERFACE LANGUAGE IS CHOSEN BY THE USER (2026-09-19) ─────────────────────
 * Until then it was English only, a decision from prompt 6. The owner asked for Persian
 * as well, with a switch. The language is a COOKIE, not a URL segment, so the paragraph
 * above still holds: there is one `/dashboard`, not two. See `modules/dashboard/i18n/`.
 *
 * This layout still renders `lang="en" dir="ltr"`, and that is not an oversight. Reading
 * the cookie here would be a request read in a ROOT layout, which has no Suspense boundary
 * above it under Cache Components. `DashboardIntlProvider` (in the `(shell)` layout and on
 * the sign-in page) renders a wrapper with the right `lang` and `dir` for the first paint,
 * and mirrors both onto `<html>` for what portals outside it.
 *
 * The fonts are `common/styles/fonts.ts`, shared with `app/[locale]/layout.tsx`. Futura Bk
 * BT is preloaded and is the face of every English screen. B Nazanin is loaded with
 * `preload: false`, and its variable only DEFINES a family: an English screen never names
 * it, so its file is fetched only when a Persian screen renders.
 *
 * ─── IT STAYS DARK (prompt 17) ────────────────────────────────────────────────────
 * The public site has a light theme keyed on `html[data-theme="light"]`, and only the
 * public layout's head script ever writes that attribute. This layout renders no such
 * script, so its `<html>` never carries it and the dashboard stays dark whatever the OS
 * prefers. That is also why `colorScheme` below is still `'dark'`.
 *
 * ─── WHAT IT DOES NOT IMPORT ──────────────────────────────────────────────────────
 * None of the five ported stylesheets. `shell.css` and `panel.css` describe a five-column
 * editorial index and `i18n.css` describes a Persian document; the dashboard is neither, and
 * AGENTS.md already reserves Tailwind utilities for exactly this surface. `globals.css` IS
 * imported, because it is the token layer both surfaces share — that is what makes this a
 * platinum-on-black admin tool rather than a default Tailwind one.
 *
 * ─── NOTHING UNDER HERE IS EVER CACHED ────────────────────────────────────────────
 * No `'use cache'` anywhere in this subtree. An editor who is shown the value they just
 * replaced cannot tell a stale cache from a failed save, and will save again. The dashboard
 * reads go through the uncached half of `project-service.ts` for the same reason.
 */
import type { Metadata, Viewport } from 'next';
import { bNazanin, futura } from '@/common/styles/fonts';
import { Providers } from '../providers';

// Same path as the public root layout imports it from: Tailwind v4 resolves `@source`
// relative to the stylesheet, so this file must not be moved or re-exported.
import '../globals.css';

export const viewport: Viewport = {
  // Dark-only: the dashboard has no light theme (see above). Declaring it paints form
  // controls and scrollbars to match before first paint, which matters more here — this
  // surface is mostly controls. The one literal a viewport may carry; it equals `--s-0`.
  colorScheme: 'dark',
  themeColor: '#0a0a0a',
};

export const metadata: Metadata = {
  // The template carries only the brand, which is Latin in both languages; each screen's
  // own title is translated where the screen reads the dashboard's locale.
  title: { default: 'Moslehi Fard', template: '%s — Moslehi Fard' },
  /**
   * Belt as well as braces. `app/robots.ts` already disallows `/dashboard` from the same
   * `PRIVATE_ROUTES` array the gate reads, and this adds the per-page directive — the two
   * fail differently: `robots.txt` is a request a crawler may ignore, and a `noindex` header
   * is honoured by the ones that matter even when they arrive at a URL directly.
   *
   * Neither is the privacy mechanism. The session check on the route is.
   */
  robots: { index: false, follow: false, nocache: true },
};

export default function DashboardRootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html
      lang="en"
      dir="ltr"
      className={`${futura.variable} ${bNazanin.variable}`}
      data-scroll-behavior="smooth"
    >
      <body className="bg-s-0 text-t-md">
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
