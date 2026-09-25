// scripts/copy-pdfjs-assets.mjs
/**
 * Copies pdf.js's static data files into `public/pdfjs/`, so the PDF viewer loads them from
 * THIS app's origin and never from a CDN (prompt 27).
 *
 *   node_modules/pdfjs-dist/cmaps           -> public/pdfjs/cmaps/            `cMapUrl`
 *   node_modules/pdfjs-dist/standard_fonts  -> public/pdfjs/standard_fonts/   `standardFontDataUrl`
 *   node_modules/pdfjs-dist/wasm            -> public/pdfjs/wasm/             `wasmUrl`
 *
 * What each is for: the cMaps map character codes to glyphs for CJK and other non-Latin text
 * that a PDF did not embed a mapping for; the standard fonts are the fourteen PDF base fonts
 * (Helvetica, Times, …) a PDF may name without embedding; the WebAssembly decoders handle
 * JPEG 2000 and JBIG2 images and colour profiles. Without them pdf.js still draws most pages
 * and logs a warning for the rest. The option objects that point at them are in
 * `src/common/components/pdf/PdfDocument.tsx`. The worker is NOT copied: the bundler emits it
 * as a same-origin asset from `new URL(…, import.meta.url)` in that same file.
 *
 * RUN BY `predev` AND `prebuild`, so `npm run dev`, `npm run build` and the Dockerfile's
 * `npm run build` all find the files, and the runner stage's `COPY /app/public` ships them.
 * The copies are NOT committed (`/public/pdfjs/` is in `.gitignore`): they are a function of
 * the installed `pdfjs-dist`, and committing them would let the two drift apart silently on
 * the next upgrade.
 *
 * IDEMPOTENT: each target directory is removed and copied afresh, so a run after an upgrade
 * leaves no file from the previous version behind, and a second run changes nothing.
 * Plain Node, no dependency and no TypeScript, because it runs before anything is built.
 */
import { cpSync, existsSync, mkdirSync, rmSync } from 'node:fs';
import { createRequire } from 'node:module';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const require = createRequire(import.meta.url);
const root = join(dirname(fileURLToPath(import.meta.url)), '..');
// Resolved, not assumed at `node_modules/pdfjs-dist`: npm may nest it under `react-pdf`.
const source = dirname(require.resolve('pdfjs-dist/package.json'));
const target = join(root, 'public', 'pdfjs');

const DIRECTORIES = ['cmaps', 'standard_fonts', 'wasm'];

mkdirSync(target, { recursive: true });
for (const directory of DIRECTORIES) {
  const from = join(source, directory);
  if (!existsSync(from)) {
    // A pdfjs-dist that stopped shipping one of these must fail the build, not ship a viewer
    // that quietly fetches nothing and warns in every visitor's console.
    throw new Error(`copy-pdfjs-assets: ${from} does not exist — did pdfjs-dist change layout?`);
  }
  const to = join(target, directory);
  rmSync(to, { recursive: true, force: true });
  cpSync(from, to, { recursive: true });
}

const { version } = require('pdfjs-dist/package.json');
console.log(`copy-pdfjs-assets: pdfjs-dist ${version} -> public/pdfjs/{${DIRECTORIES.join(',')}}`);
