// scripts/optimize-banners.mjs
/**
 * Compress the index-card banners to fit a 300 KB budget.
 *
 * The sources are `design/banners/<Name>.png` — moved there out of `public/` in prompt 44,
 * because nothing at runtime reads a banner PNG: the front page serves the WebP. For every
 * `<Name>.png` it writes:
 *   - `public/banners/<name>.webp` — what the front page serves, and
 *   - `design/banners/<Name>.png`  — the source re-encoded as a quantised palette PNG,
 * each stepping quality down until the file is under the budget. The untouched originals
 * are copied to `backups/banners/` (git-ignored) before anything is overwritten, and a
 * second run reads from that backup, so re-running never compresses an already
 * compressed file again.
 *
 * Run with `node scripts/optimize-banners.mjs`. `sharp` is already installed as Next's
 * image optimizer; this adds no dependency.
 */
import { access, chmod, copyFile, mkdir, readdir, stat, writeFile } from 'node:fs/promises';
import path from 'node:path';
import sharp from 'sharp';

const ROOT = path.resolve(import.meta.dirname, '..');
const SRC_DIR = path.join(ROOT, 'design/banners');
const OUT_DIR = path.join(ROOT, 'public/banners');
const BACKUP_DIR = path.join(ROOT, 'backups/banners');
const BUDGET = 300 * 1024;
// Twice the widest slot a banner fills: a resting column is ~20vw, a stacked one is the
// phone's width, and the sources are 793px wide already — so this never upscales.
const MAX_WIDTH = 800;

const exists = p =>
  access(p).then(
    () => true,
    () => false,
  );

/** Encode with each setting in turn, best first, until the buffer fits the budget. */
async function fit(label, encode, settings) {
  for (const q of settings) {
    const buf = await encode(q);
    if (buf.length <= BUDGET) return { buf, q };
  }
  throw new Error(`${label}: could not get under ${BUDGET / 1024} KB`);
}

const kb = n => `${(n / 1024).toFixed(0)} KB`;

await mkdir(BACKUP_DIR, { recursive: true });
const files = (await readdir(SRC_DIR)).filter(f => f.toLowerCase().endsWith('.png'));

for (const file of files) {
  const live = path.join(SRC_DIR, file);
  const backup = path.join(BACKUP_DIR, file);
  if (!(await exists(backup))) await copyFile(live, backup);

  const base = () => sharp(backup).resize({ width: MAX_WIDTH, withoutEnlargement: true });
  const original = (await stat(backup)).size;

  const webp = await fit(
    `${file} → webp`,
    q => base().webp({ quality: q, effort: 6, smartSubsample: true }).toBuffer(),
    [82, 78, 74, 70, 65, 60, 55, 50],
  );
  const webpName = `${path.basename(file, path.extname(file)).toLowerCase()}.webp`;
  await writeFile(path.join(OUT_DIR, webpName), webp.buf);
  await chmod(path.join(OUT_DIR, webpName), 0o644);

  // A full-width photograph does not fit 300 KB as a 256-colour dithered palette (~570 KB);
  // the size is driven by the palette and the dither noise, so the ladder steps those down.
  const png = await fit(
    `${file} → png`,
    ([colours, dither]) =>
      base()
        .png({ palette: true, quality: 80, colours, dither, compressionLevel: 9, effort: 10 })
        .toBuffer(),
    [
      [256, 1],
      [256, 0.6],
      [192, 0.5],
      [128, 0.5],
      [96, 0.4],
      [64, 0.3],
    ],
  );
  await writeFile(live, png.buf);
  // The uploads arrived as 0600; the server process must be able to read what it serves.
  await chmod(live, 0o644);

  console.log(
    `${file.padEnd(14)} ${kb(original).padStart(8)}  →  ${webpName} ${kb(webp.buf.length)} (q${webp.q}),  png ${kb(png.buf.length)} (${png.q[0]} colours)`,
  );
}
