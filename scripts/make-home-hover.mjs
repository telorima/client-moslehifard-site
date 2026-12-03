// scripts/make-home-hover.mjs
/**
 * The front page's hover pictures, cut from its own backdrop (prompt 45).
 *
 * `node scripts/make-home-hover.mjs` writes ten files: `public/home/hover/<id>-night.webp`
 * and `<id>-day.webp` for each NAV section, and prints a table of what it wrote plus the
 * overlap check below. Each is a PORTRAIT crop of the theme's own backdrop — the night
 * photograph for the dark theme (`public/home/landing-night.webp`, 1280 × 720) and the
 * owner's day photograph for the light one (`public/home/landing.webp`, 1364 × 768) — so
 * hovering a column reads as looking closer into the scene behind it, not as another
 * photograph. Made here, by sharp, from the owner's own files: no image service.
 *
 * THE CROPS are constants (`CROPS`), one per section, in NORMALISED coordinates of the scene:
 * the two photographs are the same frame at two sizes (the roof's tip, the lantern and the
 * lone pine sit at the same fractions in both, measured), so one rectangle names the same
 * subject in both themes. Each is given by its top-left corner and its height; the width
 * follows from `ASPECT`.
 *
 *   ASPECT   the column box's width over its height, the median of the three boxes measured
 *            at 1280 × 720 (207 × 562), 1440 × 900 (233 × 702) and 1920 × 1080 (311 × 842):
 *            1 : 2.71. `object-fit: cover` then crops almost nothing at the common sizes.
 *   ZOOM     how much closer the crop is than the backdrop behind it at 1280 × 720, where
 *            the night photograph is shown 1 : 1 and the column is 561.6px tall: a crop
 *            `h` of the scene tall, shown in that box, is magnified 0.78 / h. Kept within
 *            1.15–1.5, so it is visibly closer without turning into a texture.
 *   LIFT     a gentle exposure lift (a straight multiply of every channel, no hue shift, no
 *            curve), so the lit column reads as lit — prompt 42 measured about 6% as the
 *            amount that reads that way without looking like another photograph.
 *
 * NEVER UPSCALED: each file is written at the crop's own pixel size. The browser magnifies it
 * to the column, as it magnifies the backdrop itself.
 *
 * THE OVERLAP CHECK: a crop must not be the strip of the backdrop directly behind its own
 * column, or the hover would change nothing visible. The script maps that strip into scene
 * coordinates at 1280 × 720 and 1440 × 900, in BOTH locales (on `/fa` the row runs right to
 * left, so Projects' column is the rightmost one), and prints the share of the crop that
 * falls inside it. The mapping mirrors the shell's tokens: `--stage-x` 9.5vw, `--head-h`
 * max(15vh, 4.5rem), `--foot-h` max(7vh, 3rem), five equal columns, the box inset 0.
 *
 * Settings are `convert-public-webp.mjs`'s for a photograph: quality 80, effort 6,
 * `smartSubsample`. `sharp` is already installed as Next's image optimizer.
 */
import { mkdir, stat } from 'node:fs/promises';
import path from 'node:path';
import sharp from 'sharp';

const ROOT = path.resolve(import.meta.dirname, '..');
const OUT = path.join(ROOT, 'public/home/hover');

const SOURCES = {
  night: path.join(ROOT, 'public/home/landing-night.webp'),
  day: path.join(ROOT, 'public/home/landing.webp'),
};

/** The column box's width / height (1 : 2.71). */
const ASPECT = 1 / 2.71;
/** The scene's own aspect: both photographs are 16 : 9. */
const SCENE = 16 / 9;
/** The exposure lift — 1 is none. */
const LIFT = 1.06;
const PHOTO = { quality: 80, effort: 6, smartSubsample: true };

/**
 * One rectangle per section, in fractions of the scene: `x`, `y` its top-left corner, `h` its
 * height. Picked by eye on both photographs, each away from its own column (see the check).
 */
const CROPS = {
  // The lit living room under the roof: the downlights, the amber wall, the sofa's end.
  projects: { x: 0.0, y: 0.26, h: 0.6 },
  // The cantilevered roof's edge running up into the pines above it.
  design: { x: 0.39, y: 0.0, h: 0.6 },
  // The terrace lantern and the lit trees beside it.
  media: { x: 0.336, y: 0.42, h: 0.52 },
  // The lone pine against the mountains and the valley's lights.
  about: { x: 0.703, y: 0.36, h: 0.6 },
  // The infinity pool's reflection and the horizon beyond it.
  contact: { x: 0.8755, y: 0.4, h: 0.6 },
};

/** The crop's width as a fraction of the scene's width. */
const widthOf = c => (c.h * ASPECT) / SCENE;

function pixelRect(c, w, h) {
  const left = Math.round(c.x * w);
  const top = Math.round(c.y * h);
  const width = Math.min(Math.round(widthOf(c) * w), w - left);
  const height = Math.min(Math.round(c.h * h), h - top);
  return { left, top, width, height };
}

/* ---- the overlap check ------------------------------------------------------- */

/** The column strip behind slot `k`, in scene fractions, for a viewport `vw × vh`. */
function stripAt(k, vw, vh) {
  const stageX = (vw >= 992 ? 0.095 : 0.08) * vw;
  const head = vw >= 992 ? Math.max(0.15 * vh, 72) : Math.max(0.1 * vh, 60);
  const foot = vw >= 992 ? Math.max(0.07 * vh, 48) : Math.max(0.05 * vh, 40);
  const colW = (vw - 2 * stageX) / 5;
  // The scene cover-fitted and centred, in the scene's own unit (its width = 1).
  const s = Math.max(vw, vh * SCENE);
  const ox = (vw - s) / 2;
  const oy = (vh - s / SCENE) / 2;
  const x0 = stageX + k * colW;
  return {
    x: (x0 - ox) / s,
    y: ((head - oy) / s) * SCENE,
    w: colW / s,
    h: ((vh - head - foot) / s) * SCENE,
  };
}

function overlap(c, strip) {
  const a = { x: c.x, y: c.y, w: widthOf(c), h: c.h };
  const ix = Math.max(0, Math.min(a.x + a.w, strip.x + strip.w) - Math.max(a.x, strip.x));
  const iy = Math.max(0, Math.min(a.y + a.h, strip.y + strip.h) - Math.max(a.y, strip.y));
  return (ix * iy) / (a.w * a.h);
}

const pct = v => `${(v * 100).toFixed(0)}%`;

async function main() {
  await mkdir(OUT, { recursive: true });
  const ids = Object.keys(CROPS);
  const rows = [];
  for (const [theme, src] of Object.entries(SOURCES)) {
    const meta = await sharp(src).metadata();
    for (const id of ids) {
      const rect = pixelRect(CROPS[id], meta.width, meta.height);
      const file = path.join(OUT, `${id}-${theme}.webp`);
      let img = sharp(src).extract(rect);
      if (LIFT !== 1) img = img.linear(LIFT, 0);
      await img.webp(PHOTO).toFile(file);
      const { size } = await stat(file);
      rows.push({
        file: path.relative(ROOT, file),
        crop: `${rect.left},${rect.top} ${rect.width}×${rect.height}`,
        zoom: (0.78 / CROPS[id].h).toFixed(2),
        out: `${rect.width}×${rect.height}`,
        bytes: size,
      });
    }
  }
  console.table(rows);

  const checks = ids.map((id, k) => {
    const row = { section: id };
    for (const [vw, vh] of [
      [1280, 720],
      [1440, 900],
    ]) {
      row[`en ${vw}`] = pct(overlap(CROPS[id], stripAt(k, vw, vh)));
      row[`fa ${vw}`] = pct(overlap(CROPS[id], stripAt(4 - k, vw, vh)));
    }
    return row;
  });
  console.log('Share of each crop inside its own column strip (lower is more different):');
  console.table(checks);
}

await main();
