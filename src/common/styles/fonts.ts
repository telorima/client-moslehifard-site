// src/common/styles/fonts.ts
/**
 * THE PERSIAN WEBFONT — Morabba, self-hosted from `public/fonts/` (2026-09-19).
 *
 * It replaced Vazirmatn (`next/font/google`) at the owner's request, and it keeps every
 * rule that font was loaded under, because the reasons were about the LOADING, not the face:
 *
 *  - `variable`, not `className`: the family reaches the Persian stacks in
 *    `common/styles/i18n.css` and `app/globals.css` as `--f-morabba`, through the token
 *    layer, and next/font's generated fallback metrics come with it.
 *  - `display: 'swap'`: Persian paints at once in the fallback and re-renders when the file
 *    arrives. A FOIT on the primary reading font is a blank page.
 *  - `preload: false`, THE LOAD-BEARING OPTION. A preload is emitted by the layout, which
 *    both locales share, so it would download Persian files on every English page. Without
 *    it the browser fetches a weight only when something resolves to it — under
 *    `html.is-fa` or `[data-dashboard-locale='fa']`, and nowhere else — and only the
 *    weights actually used.
 *
 * One module, imported by BOTH root layouts, so the two surfaces cannot drift onto
 * different files. next/font copies the files into `_next/static/media` with hashed names;
 * the copies in `public/fonts/` are the source, not what the page loads.
 *
 * Heavy and Black both declare weight 900 in the files themselves; Heavy is mapped to 950
 * so the two stay distinct instead of one silently shadowing the other.
 */
import localFont from 'next/font/local';

export const morabba = localFont({
  src: [
    { path: '../../../public/fonts/Morabba-UltraLight.woff2', weight: '200', style: 'normal' },
    { path: '../../../public/fonts/Morabba-Light.woff2', weight: '300', style: 'normal' },
    { path: '../../../public/fonts/Morabba-Regular.woff2', weight: '400', style: 'normal' },
    { path: '../../../public/fonts/Morabba-Medium.woff2', weight: '500', style: 'normal' },
    { path: '../../../public/fonts/Morabba-SemiBold.woff2', weight: '600', style: 'normal' },
    { path: '../../../public/fonts/Morabba-Bold.woff2', weight: '700', style: 'normal' },
    { path: '../../../public/fonts/Morabba-ExtraBold.woff2', weight: '800', style: 'normal' },
    { path: '../../../public/fonts/Morabba-Black.woff2', weight: '900', style: 'normal' },
    { path: '../../../public/fonts/Morabba-Heavy.woff2', weight: '950', style: 'normal' },
  ],
  display: 'swap',
  preload: false,
  variable: '--f-morabba',
});
