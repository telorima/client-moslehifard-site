// scripts/home-cards-geometry.mjs
/**
 * The geometry `scripts/cut-home-cards.mjs` cuts the front page's photograph by (prompt 41).
 * PURE: no file, no `sharp`, so `__tests__/home-cards-geometry.test.ts` can check it.
 *
 * It answers one question: for each of the five front-page columns, which rectangle of
 * `public/home/landing.jpg` sits under that column's hover box, on any desktop screen? The
 * hover box is `.col__art`. Prompt 42 fills it with that column's crop of the SAME photograph
 * the backdrop shows (`HomeBackdrop`), so the crop must cover every pixel the box can sit
 * over, at every viewport the five columns exist at (above 860px; below it they stack and the
 * art is `display: none`, `route.css`).
 *
 * ─── THE TOKENS THIS MIRRORS ── change them, change this, re-run `npm run home:cards` ──
 *   `--stage-x`  9.5vw ≥992px, 8vw below          `src/app/globals.css` (:root, and the
 *   `--head-h`   max(15vh, 4.5rem) / max(10vh, 3.75rem)    `max-width: 991.98px` block)
 *   `--foot-h`   max(7vh, 3rem)    / max(5vh, 2.5rem)
 *   five equal columns between the gutters         `shell.css`: `.col { flex: 1 1 20% }`
 *   `.col__art`  inset: 0, inline 5% of the column `shell.css` `.col__art`, `route.css`
 *                                                  `.col__art { inset-inline: 5% }`
 * `rem` is 16px: nothing on the site changes the root font size.
 *
 * The photograph is `object-fit: cover; object-position: center` on the whole viewport
 * (`home.css`): scale `s = max(vw / iw, vh / ih)`, origin `((vw − iw·s) / 2, (vh − ih·s) / 2)`,
 * so viewport point (x, y) is image point ((x − ox) / s, (y − oy) / s).
 *
 * SLOTS ARE PHYSICAL. Slot 0 is the LEFTMOST column on screen. ~~The photograph does not
 * mirror with the language, but `/fa`'s columns do (`i18n.css`: `.cols { flex-direction:
 * row-reverse }`), so the column `data-i="0"` (Projects) is slot 0 on `/en` and slot 4 on
 * `/fa`.~~ They do not mirror either (prompt 42, measured): `dir="rtl"` and `row-reverse`
 * cancel, so `data-i` is the slot in both locales. The generated CSS spells that mapping out;
 * nothing here knows about locales.
 */

const REM = 16;

/** Where the shell switches from pargar's wide geometry to its narrow one. */
export const NARROW_BELOW = 992;
/** Below this the columns stack into rows and have no hover picture. */
export const COLUMNS_FROM = 861;

/** `--stage-x`, `--head-h` and `--foot-h` in CSS px, for a viewport. */
export function shellGeometry(vw, vh) {
  if (vw < NARROW_BELOW) {
    return {
      stageX: 0.08 * vw,
      head: Math.max(0.1 * vh, 3.75 * REM),
      foot: Math.max(0.05 * vh, 2.5 * REM),
    };
  }
  return {
    stageX: 0.095 * vw,
    head: Math.max(0.15 * vh, 4.5 * REM),
    foot: Math.max(0.07 * vh, 3 * REM),
  };
}

/** The hover box (`.col__art`) of physical slot `slot` (0–4), in viewport px. */
export function hoverBox(vw, vh, slot) {
  const { stageX, head, foot } = shellGeometry(vw, vh);
  const colW = (vw - 2 * stageX) / 5;
  const left = stageX + slot * colW;
  return { x0: left + 0.05 * colW, y0: head, x1: left + 0.95 * colW, y1: vh - foot };
}

/** `object-fit: cover; object-position: center` of an `iw × ih` image on the viewport. */
export function coverMap(vw, vh, iw, ih) {
  const s = Math.max(vw / iw, vh / ih);
  return { s, ox: (vw - iw * s) / 2, oy: (vh - ih * s) / 2 };
}

/** A viewport rectangle in image px. */
export function toImage(rect, { s, ox, oy }) {
  return {
    x0: (rect.x0 - ox) / s,
    y0: (rect.y0 - oy) / s,
    x1: (rect.x1 - ox) / s,
    y1: (rect.y1 - oy) / s,
  };
}

/** The desktop viewports the crops are derived from, as the prompt fixed them. */
export function viewportSweep() {
  const widths = [861, 991, 992, 1024, 1280, 1366, 1440, 1536, 1680, 1920, 2560, 3440, 3840];
  const heights = [600, 720, 768, 800, 900, 1024, 1080, 1200, 1440, 1600, 2160];
  const out = [];
  for (const width of widths) {
    for (const height of heights) {
      const ratio = width / height;
      if (ratio >= 0.55 && ratio <= 2.4) out.push({ width, height });
    }
  }
  return out;
}

/**
 * Each slot's crop: the union, over `viewports`, of its hover box in image px, plus `bleed`
 * px, rounded OUT to whole pixels and clamped to the image. `by` names the viewport that
 * pushed each edge furthest out, for the report.
 */
export function cardRects(iw, ih, viewports = viewportSweep(), bleed = 2) {
  const rects = [];
  for (let slot = 0; slot < 5; slot++) {
    let x0 = Infinity;
    let y0 = Infinity;
    let x1 = -Infinity;
    let y1 = -Infinity;
    // Which viewport pushed each edge out furthest — the report's "derived from".
    const by = { left: '', top: '', right: '', bottom: '' };
    for (const { width, height } of viewports) {
      const r = toImage(hoverBox(width, height, slot), coverMap(width, height, iw, ih));
      const name = `${width}×${height}`;
      if (r.x0 < x0) [x0, by.left] = [r.x0, name];
      if (r.y0 < y0) [y0, by.top] = [r.y0, name];
      if (r.x1 > x1) [x1, by.right] = [r.x1, name];
      if (r.y1 > y1) [y1, by.bottom] = [r.y1, name];
    }
    const left = Math.max(0, Math.floor(x0 - bleed));
    const top = Math.max(0, Math.floor(y0 - bleed));
    const right = Math.min(iw, Math.ceil(x1 + bleed));
    const bottom = Math.min(ih, Math.ceil(y1 + bleed));
    rects.push({ slot, x: left, y: top, w: right - left, h: bottom - top, by });
  }
  return rects;
}
