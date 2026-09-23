// src/common/styles/fonts.ts
/**
 * THE TWO WEBFONTS — both self-hosted from `public/fonts/`, both licensed files the owner
 * supplied (prompt 17). next/font copies them into `_next/static/media` with hashed names;
 * the copies in `public/fonts/` are the source, not what the page loads.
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
 * face inside Persian ones (names, `M²`, anything B Nazanin has no glyph for), so the
 * preload the shared layout emits is never a wasted request on either locale.
 * One file, Book (400): nothing on the site sets another weight.
 *
 * ─── B NAZANIN — the Persian face, and it is NOT preloaded ────────────────────────
 * The third Persian face since the port (prompt 17; AGENTS.md has the history), and it
 * keeps every rule the earlier two were loaded under, because the reasons were about the LOADING,
 * not the face:
 *
 *  - `preload: false`, THE LOAD-BEARING OPTION. A preload is emitted by the layout, which
 *    both locales share, so it would download the Persian file on every English page.
 *    Without it the browser fetches the file only when something resolves to it — under
 *    `html.is-fa` or `[data-dashboard-locale='fa']`, and nowhere else.
 *  - `adjustFontFallback: false`, NEW WITH B NAZANIN. By default next/font folds a
 *    size-adjusted local Arial into the variable (`'bNazanin', 'bNazanin Fallback'`), and
 *    Arial has Latin glyphs — so every Latin run on a Persian page would stop at Arial and
 *    never reach Futura, which the Persian stacks name next. B Nazanin has no Latin letters,
 *    so without the Arial step a Latin run falls through to Futura, as intended. The cost:
 *    Persian text swaps from an unadjusted fallback, a small reflow on a ~20KB file.
 *
 * The owner supplied Regular (400) only; there is no Bold file. Nothing on the public site
 * asks for bold, and `base.css` sets `font-synthesis-weight: none` there. Add the Bold file
 * as a second `src` entry (weight '700') if one arrives.
 */
import localFont from 'next/font/local';

export const futura = localFont({
  src: [{ path: '../../../public/fonts/FuturaBkBT.woff2', weight: '400', style: 'normal' }],
  display: 'swap',
  preload: true,
  variable: '--f-futura',
});

export const bNazanin = localFont({
  src: [{ path: '../../../public/fonts/BNazanin.woff2', weight: '400', style: 'normal' }],
  display: 'swap',
  preload: false,
  adjustFontFallback: false,
  variable: '--f-bnazanin',
});
