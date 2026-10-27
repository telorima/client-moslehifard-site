// src/common/styles/fonts.ts
/**
 * ~~THE TWO WEBFONTS~~ ~~THE THREE WEBFONTS (prompt 39)~~ THE FOUR WEBFONTS (prompt 41) — all
 * self-hosted from `public/fonts/`. Futura and Morabba are licensed files the owner supplied;
 * Vazirmatn and Marcellus are OFL-1.1, each with its licence beside it (`Vazirmatn-OFL.txt`,
 * `Marcellus-OFL.txt`). next/font copies them
 * into `_next/static/media` with hashed names; the copies in `public/fonts/` are the source,
 * not what the page loads.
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
 * face inside Persian ones (names, `M²`, anything ~~Morabba has~~ the Persian faces have no
 * glyph left for once their own Latin letters are fenced off — see below), so the preload the
 * shared layout emits is never a wasted request on either locale.
 * One file, Book (400): nothing on the site sets another weight.
 *
 * ─── MORABBA — ~~the Persian face~~ the Persian TITLE face (prompt 39), NOT preloaded ─
 * ~~The Persian face.~~ Since prompt 39 Morabba sets only the titles of works on the Persian
 * site — card titles, the detail page's title, the viewer sidebar's title (`--f-title` in
 * `i18n.css`); Vazirmatn, below, sets everything else. It stays `preload: false`: it is now a
 * display face for a few lines per page, and every reason below still holds.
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
 *
 * ─── MARCELLUS — the front page's display serif (prompt 41), NOT preloaded ─────────
 * The owner's mock of the front page (`design/home/landing-idea.jpg`) sets the column titles,
 * their numerals and the brand name in a light, wide-tracked serif, and the project had no
 * Latin serif. Three OFL faces were scored against the mock with the visual-compare skill —
 * Marcellus, Cinzel and Cormorant Garamond, each at the size and tracking that put its caps
 * on the mock's — and Marcellus matched best on every glyph job (AGENTS.md, prompt 41).
 * `Marcellus-Regular.woff2` is `marcellus-latin-400-normal.woff2` from `@fontsource/marcellus`
 * 5.3.0 (an `npm pack` tarball, unpacked, not installed), renamed; one weight, Latin only.
 * English index only (`home.css`), so the variable is set on the English document alone.
 *
 * ─── VAZIRMATN — the Persian BODY face (prompt 39), and it is NOT preloaded ────────
 * One variable file, `Vazirmatn-Variable.woff2` (weights 100–900 on one `wght` axis), from
 * release v33.003 of github.com/rastikerdar/vazirmatn — `fonts/webfonts/Vazirmatn[wght].woff2`
 * in that release, renamed, not converted. Not `next/font/google`: every face here is local,
 * and the Docker build must not need Google at build time.
 *
 * It is loaded under MORABBA'S RULES, for Morabba's reasons:
 *  - `adjustFontFallback: false` and the SAME `unicode-range` fence. Vazirmatn carries a full
 *    Latin alphabet too (read with `fonttools`), so without the fence a Latin run on a Persian
 *    page would be set in Vazirmatn's Latin and never reach Futura.
 *  - `preload: false` — NOT the `true` prompt 39 asked for. A preload is emitted by the
 *    layout both locales share, so `preload: true` downloads this file on EVERY ENGLISH PAGE
 *    as well (measured on a production build: `/en` answered with a `Link: rel=preload`
 *    header naming `Vazirmatn_Variable…woff2` beside Futura's), and the goal is that an
 *    English page fetches no Persian file. The cost is the one Morabba already pays: on
 *    `/fa` the request starts when the stylesheet resolves a Persian glyph to the family
 *    rather than at HTML parse, a slightly later swap. Every Persian page needs it, so in
 *    practice it is requested on the first paint of `/fa` anyway.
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

/** Same fence as Morabba's: the Arabic block, ZWNJ/ZWJ and the Arabic presentation forms. */
export const vazirmatn = localFont({
  src: [
    { path: '../../../public/fonts/Vazirmatn-Variable.woff2', weight: '100 900', style: 'normal' },
  ],
  display: 'swap',
  // NOT `true`: the shared layout would preload it on every English page — see the header.
  preload: false,
  adjustFontFallback: false,
  declarations: [
    { prop: 'unicode-range', value: 'U+0600-06FF, U+200C-200D, U+FB50-FDFF, U+FE70-FEFF' },
  ],
  variable: '--f-vazirmatn',
});


/**
 * The front page's display serif (prompt 41). Latin only — the same range Google Fonts
 * serves the face's `latin` subset under — so a Persian page could never take a glyph from
 * it, and it is only referenced under `:root:not(.is-fa)` anyway (`home.css`).
 */
export const marcellus = localFont({
  src: [{ path: '../../../public/fonts/Marcellus-Regular.woff2', weight: '400', style: 'normal' }],
  display: 'swap',
  // NOT preloaded: the photograph is the index's LCP, not this text, and a preload from the
  // shared layout would fetch the file on every page of both locales.
  preload: false,
  declarations: [
    {
      prop: 'unicode-range',
      value:
        'U+0000-00FF, U+0131, U+0152-0153, U+02BB-02BC, U+02C6, U+02DA, U+02DC, U+0304, U+0308, U+0329, U+2000-206F, U+20AC, U+2122, U+2191, U+2193, U+2212, U+2215, U+FEFF, U+FFFD',
    },
  ],
  variable: '--f-marcellus',
});
