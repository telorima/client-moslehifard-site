// src/common/styles/fonts.ts
/**
 * THE TWO WEBFONTS — both self-hosted from `public/fonts/`, both licensed files the owner
 * supplied. next/font copies them into `_next/static/media` with hashed names; the copies
 * in `public/fonts/` are the source, not what the page loads.
 *
 * One module, imported by BOTH root layouts, so the two surfaces cannot drift onto
 * different files. Both faces are exposed as a `variable`, not a `className`: each family
 * reaches its stack in `app/globals.css` (and, for Persian, `common/styles/i18n.css`)
 * through the token layer, and next/font's generated fallback metrics come with it.
 * Both use `display: 'swap'`: text paints at once in the fallback and re-renders when the
 * file arrives. A FOIT on the primary reading font is a blank page.
 *
 * ─── FUTURA BK BT — the English face, and it IS preloaded ─────────────────────────
 * The face pargar.studio sets on `html` and `body`. `preload: true` is right for it and
 * would be wrong for Persian: it is the primary face of every English page AND the Latin
 * face inside Persian ones (names, `M²`, anything Morabba has no glyph left for once its
 * own Latin letters are fenced off — see below), so the preload the shared layout emits is
 * never a wasted request on either locale.
 * One file, Book (400): nothing on the site sets another weight.
 *
 * ─── MORABBA — the Persian face, and it is NOT preloaded (prompt 20) ──────────────
 * The fourth Persian face since the port (AGENTS.md has the full history of what preceded
 * it and why; Morabba itself was here once before, and is again at the owner's request). It
 * keeps every rule the earlier faces were loaded under, because the reasons were about the
 * LOADING, not the face:
 *
 *  - `preload: false`, THE LOAD-BEARING OPTION. A preload is emitted by the layout, which
 *    both locales share, so it would download the Persian file on every English page.
 *    Without it the browser fetches a weight only when something resolves to it — under
 *    `html.is-fa` or `[data-dashboard-locale='fa']`, and nowhere else.
 *  - Nine weights, 200–900 plus Heavy at 950. Heavy and Black both declare weight 900 in
 *    the files themselves; Heavy is mapped to 950 so the two stay distinct instead of one
 *    silently shadowing the other.
 *  - `adjustFontFallback: false`. By default next/font folds a size-adjusted local Arial
 *    into the variable (`'morabba', 'morabba Fallback'`), and Arial has Latin glyphs — so
 *    a Latin run on a Persian page would stop at that generated fallback and never reach
 *    Futura, which the Persian stacks name next. The cost: Persian swaps from an unadjusted
 *    fallback, a small reflow.
 *  - `declarations: [{ prop: 'unicode-range', value: … }]`, NEW WITH THIS RETURN OF
 *    MORABBA. Read with `fonttools` (`fc-query` only reports one 256-codepoint block at a
 *    time and is easy to misread by eye): Morabba's own files carry a full basic Latin
 *    alphabet (`A`–`Z`, `a`–`z`, ASCII digits) alongside the Arabic glyphs — the Persian
 *    face loaded between this one and the one before it had none, so this restriction is
 *    new. Without it, a Latin run on a Persian page — a name, `M²` — would be set in
 *    Morabba's Latin letters instead of reaching Futura, which is exactly the failure
 *    `adjustFontFallback: false` exists to prevent one step further down the stack. The
 *    `unicode-range` fences the face to the Arabic block (`U+0600–06FF`, which covers the
 *    Arabic and Persian letters actually present, U+060C–U+06F9, and both the Arabic-Indic
 *    and the Persian digits, U+0660–0669 and U+06F0–06F9), ZWNJ/ZWJ (`U+200C–200D`, outside
 *    that block), and the Arabic presentation forms Morabba also carries (`U+FB50–FDFF`,
 *    `U+FE70–FEFF`). A Latin run never matches this range, so the browser skips straight
 *    past Morabba to Futura, exactly as it already does past the generated Arial fallback.
 *
 * The Persian size nudge (`i18n.css`, `globals.css`) is untouched: it was tuned for Morabba
 * the first time around and left alone through every face since.
 */
import localFont from 'next/font/local';

export const futura = localFont({
  src: [{ path: '../../../public/fonts/FuturaBkBT.woff2', weight: '400', style: 'normal' }],
  display: 'swap',
  preload: true,
  variable: '--f-futura',
});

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
  adjustFontFallback: false,
  // Fences Morabba to the Arabic block, ZWNJ/ZWJ and the Arabic presentation forms, so a
  // Latin run falls through to Futura instead of Morabba's own Latin letters — see the
  // header above for what was measured.
  declarations: [
    { prop: 'unicode-range', value: 'U+0600-06FF, U+200C-200D, U+FB50-FDFF, U+FE70-FEFF' },
  ],
  variable: '--f-morabba',
});
