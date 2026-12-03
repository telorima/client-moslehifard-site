// scripts/convert-public-webp.mjs
/**
 * Re-encode every raster image under `public/` as WebP (prompt 44).
 *
 * `node scripts/convert-public-webp.mjs` finds every `.jpg`, `.jpeg` and `.png` under
 * `public/` — skipping `public/pdfjs/` (generated, git-ignored) and `public/fonts/` (no
 * images) — and writes a `.webp` BESIDE it with the same base name. Then it prints a table:
 * path, dimensions, old bytes, new bytes, saving. It never deletes a source: the old file is
 * removed by hand once every reference to it points at the WebP (`git rm`), so a re-run after
 * that finds nothing to do.
 *
 * `EXTRA` lists sources that live OUTSIDE `public/` and the WebP each one becomes. Today that
 * is the owner's night photograph at the repository root (`landing_night.jpg`, untracked and
 * left where it is), the dark theme's front-page backdrop.
 *
 * THE SETTINGS
 *   - A photograph (no alpha channel): lossy, quality 80, effort 6, `smartSubsample` (sharp
 *     subsamples chroma with a better filter, which keeps fine colour edges cleaner).
 *   - An image WITH alpha — the logos, the business cards, the mark: LOSSLESS, or
 *     NEAR-LOSSLESS when that is smaller and decodes to within 1 level per channel of the
 *     lossless pixels on every pixel that is not fully transparent. The logo is also a CSS
 *     mask (`route.css`), so its edges must survive untouched; lossless guarantees it.
 *   - Every file keeps its pixel dimensions. EXIF orientation is baked in with `.rotate()`
 *     (every shipped file has orientation 1 or none, so nothing turns today). Compression is
 *     the encoder's job, never a resize: `next/image` resizes per request anyway.
 *   - A WebP that comes out LARGER than its source is re-tried losslessly and the smaller
 *     encoding is kept; if it is still larger, the table says so.
 *
 * Colour: sharp converts an embedded ICC profile to sRGB and writes no profile, which is what
 * a browser assumes for an untagged WebP. Every profile shipped today is sRGB (or the
 * portrait's compact 536-byte RGB monitor profile), so the conversion is near-identity.
 *
 * `sharp` is already installed as Next's image optimizer; this adds no dependency.
 */
import { existsSync } from 'node:fs';
import { chmod, readdir, stat, writeFile } from 'node:fs/promises';
import path from 'node:path';
import sharp from 'sharp';

const ROOT = path.resolve(import.meta.dirname, '..');
const PUBLIC = path.join(ROOT, 'public');
const SKIP = new Set(['pdfjs', 'fonts'].map(d => path.join(PUBLIC, d)));
const SOURCE_EXT = /\.(jpe?g|png)$/i;

/** Sources outside `public/`, each with the WebP it becomes (paths from the repo root). */
const EXTRA = [['landing_night.jpg', 'public/home/landing-night.webp']];

const PHOTO = { quality: 80, effort: 6, smartSubsample: true };
const LOSSLESS = { lossless: true, effort: 6 };
const NEAR_LOSSLESS = { nearLossless: true, quality: 80, effort: 6 };

async function walk(dir) {
  const out = [];
  for (const entry of await readdir(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      if (!SKIP.has(full)) out.push(...(await walk(full)));
    } else if (SOURCE_EXT.test(entry.name)) {
      out.push(full);
    }
  }
  return out;
}

const encode = (src, options) => sharp(src).rotate().webp(options).toBuffer();

/** Decoded RGBA of a buffer or a file, for the near-lossless check. */
const rgba = input => sharp(input).rotate().ensureAlpha().raw().toBuffer();

/** The largest per-channel difference over every pixel that is not fully transparent. */
function maxDelta(a, b) {
  let max = 0;
  for (let i = 0; i < a.length; i += 4) {
    if (a[i + 3] === 0 && b[i + 3] === 0) continue;
    for (let c = 0; c < 4; c++) max = Math.max(max, Math.abs(a[i + c] - b[i + c]));
  }
  return max;
}

async function convert(src, dest) {
  const meta = await sharp(src).metadata();
  const old = (await stat(src)).size;
  let buf;
  let how;
  if (meta.hasAlpha) {
    const lossless = await encode(src, LOSSLESS);
    const near = await encode(src, NEAR_LOSSLESS);
    const delta = maxDelta(await rgba(lossless), await rgba(near));
    if (near.length < lossless.length && delta <= 1) {
      buf = near;
      how = `near-lossless (Δ${delta})`;
    } else {
      buf = lossless;
      how = `lossless${near.length < lossless.length ? ` (near Δ${delta})` : ''}`;
    }
  } else {
    buf = await encode(src, PHOTO);
    how = 'q80';
    if (buf.length >= old) {
      const lossless = await encode(src, LOSSLESS);
      if (lossless.length < buf.length) {
        buf = lossless;
        how = 'lossless';
      }
    }
  }
  const out = await sharp(buf).metadata();
  if (out.width !== meta.width || out.height !== meta.height) {
    throw new Error(`${src}: ${meta.width}x${meta.height} became ${out.width}x${out.height}`);
  }
  await writeFile(dest, buf);
  await chmod(dest, 0o644);
  return { size: `${meta.width}x${meta.height}`, old, now: buf.length, how };
}

const jobs = (await walk(PUBLIC)).map(src => [src, src.replace(SOURCE_EXT, '.webp')]);
for (const [src, dest] of EXTRA) {
  const from = path.join(ROOT, src);
  if (existsSync(from)) jobs.push([from, path.join(ROOT, dest)]);
  else console.log(`skip: ${src} is not there`);
}

const rel = p => path.relative(ROOT, p);
const rows = [];
let before = 0;
let after = 0;
for (const [src, dest] of jobs) {
  const r = await convert(src, dest);
  before += r.old;
  after += r.now;
  const saving = (1 - r.now / r.old) * 100;
  rows.push([
    `${rel(src)} → ${path.basename(dest)}`,
    r.size,
    r.old,
    r.now,
    `${saving.toFixed(1)}%${r.now >= r.old ? ' LARGER' : ''}`,
    r.how,
  ]);
}

const header = ['file', 'size', 'old bytes', 'new bytes', 'saving', 'encoding'];
const widths = header.map((h, i) => Math.max(h.length, ...rows.map(r => String(r[i]).length)));
const line = r => r.map((c, i) => String(c).padEnd(widths[i])).join('  ');
console.log(line(header));
for (const r of rows) console.log(line(r));
if (rows.length) {
  console.log(
    `total ${before} → ${after} bytes (${((1 - after / before) * 100).toFixed(1)}% saved)`,
  );
}
