// scripts/grade-landing.mjs
/**
 * The front page's colour grade (prompt 43). `node scripts/grade-landing.mjs`.
 *
 * The owner's mock (`design/home/landing-idea.jpg`, 1280 × 720) sets the evening photograph
 * DARKER AND LESS SATURATED than `public/home/landing.jpg`, by a curve rather than a flat
 * multiplier: prompt 41 measured mock ÷ photograph at 0.60–0.68 in the sky, 0.63–0.69 on the
 * mountains, 0.68–0.73 on the pool and 0.83–0.87 in the sunset. Prompt 41 left the grade out
 * only because prompt 42 laid byte-exact crops of the ungraded file over it; prompt 43
 * retired those crops, so the backdrop can carry the mock's grade.
 *
 * What this does, from the two files and nothing else:
 *
 *   1. Cover-fits the photograph to the mock's 1280 × 720 frame (sharp `fit: cover`,
 *      centred — the backdrop's own `object-fit: cover`), so pixel (x, y) is the same place
 *      in both images.
 *   2. Masks out the mock's chrome — the masthead, the title row and its hairlines, the
 *      picture card, the footer — which are not photograph.
 *   3. Fits, per channel, a curve from photograph to mock in two forms and keeps the one
 *      with the smaller mean absolute error over the unmasked pixels:
 *        - `lut`:   a monotone lookup table — the median mock value for every photograph
 *                   value, made non-decreasing by pool-adjacent-violators, gaps filled by
 *                   linear interpolation, lightly smoothed;
 *        - `gamma`: out = 255 · gain · (in / 255)^gamma, by grid search.
 *      `--form lut|gamma` forces one.
 *   4. Applies the chosen curve to the FULL-SIZE photograph and writes
 *      `public/home/landing-dusk.jpg` (quality 90, mozjpeg). `landing.jpg` stays the source:
 *      replace it and re-run this.
 *
 * It prints the fitted parameters (AGENTS.md, prompt 43, records the run).
 */
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const SOURCE = path.join(ROOT, 'public/home/landing.jpg');
const MOCK = path.join(ROOT, 'design/home/landing-idea.jpg');
const OUT = path.join(ROOT, 'public/home/landing-dusk.jpg');

/**
 * The mock's chrome, in its own 1280 × 720 pixels, generously padded: measured with sharp
 * (AGENTS.md, prompt 43). Everything outside these boxes is the photograph.
 */
const CHROME = [
  { x: 30, y: 20, w: 280, h: 60, what: 'the wordmark' },
  { x: 1050, y: 20, w: 210, h: 50, what: 'the switches and the menu icon' },
  { x: 70, y: 330, w: 790, h: 50, what: 'the title row, numerals and hairlines' },
  { x: 838, y: 148, w: 182, h: 462, what: 'the picture card and its frame' },
  { x: 30, y: 655, w: 260, h: 35, what: 'the footer city, hairline and clock' },
  { x: 1030, y: 655, w: 220, h: 35, what: 'the copyright' },
];

const form = process.argv.includes('--form')
  ? process.argv[process.argv.indexOf('--form') + 1]
  : null;
const outArg = process.argv.includes('--out')
  ? process.argv[process.argv.indexOf('--out') + 1]
  : null;

const mock = await sharp(MOCK).removeAlpha().raw().toBuffer({ resolveWithObject: true });
const { width: W, height: H } = mock.info;
const photo = await sharp(SOURCE)
  .removeAlpha()
  .resize(W, H, { fit: 'cover', position: 'centre' })
  .raw()
  .toBuffer();

const masked = (x, y) => CHROME.some(b => x >= b.x && x < b.x + b.w && y >= b.y && y < b.y + b.h);

/** samples[c][v] = every mock value seen where the photograph's channel c is v. */
const samples = [0, 1, 2].map(() => Array.from({ length: 256 }, () => []));
for (let y = 0; y < H; y++) {
  for (let x = 0; x < W; x++) {
    if (masked(x, y)) continue;
    const i = (y * W + x) * 3;
    for (let c = 0; c < 3; c++) samples[c][photo[i + c]].push(mock.data[i + c]);
  }
}

const median = list => {
  const s = [...list].sort((a, b) => a - b);
  return s[s.length >> 1];
};
/** med[c][v] and count[c][v], computed once: the grid search below reads them thousands of times. */
const med = samples.map(ch => ch.map(list => (list.length ? median(list) : 0)));
const count = samples.map(ch => ch.map(list => list.length));

/** Pool-adjacent-violators: the closest non-decreasing sequence, weighted. */
function isotonic(values, weights) {
  const blocks = [];
  for (let i = 0; i < values.length; i++) {
    blocks.push({ v: values[i], w: weights[i], n: 1 });
    while (blocks.length > 1 && blocks.at(-2).v > blocks.at(-1).v) {
      const b = blocks.pop();
      const a = blocks.pop();
      const w = a.w + b.w;
      blocks.push({ v: (a.v * a.w + b.v * b.w) / w, w, n: a.n + b.n });
    }
  }
  return blocks.flatMap(b => Array(b.n).fill(b.v));
}

function fitLut(c, tail) {
  const xs = [];
  const ys = [];
  const ws = [];
  for (let v = 0; v < 256; v++) {
    if (count[c][v] < 8) continue; // too few to trust
    xs.push(v);
    ys.push(med[c][v]);
    ws.push(count[c][v]);
  }
  const mono = isotonic(ys, ws);
  const lut = new Float64Array(256);
  for (let v = 0; v < 256; v++) {
    if (v <= xs[0]) lut[v] = (mono[0] * v) / Math.max(1, xs[0]);
    else if (v >= xs.at(-1)) {
      // Past the last value with enough samples (blue above ~160 is a few hundred pixels:
      // the lamps), follow the gamma fit rather than going flat, never below the last value.
      lut[v] = Math.max(mono.at(-1), tail[v]);
    } else {
      let k = 1;
      while (xs[k] < v) k++;
      const t = (v - xs[k - 1]) / (xs[k] - xs[k - 1]);
      lut[v] = mono[k - 1] + t * (mono[k] - mono[k - 1]);
    }
  }
  // A light 5-tap smoothing so a JPEG-noisy step does not band; stays non-decreasing.
  const smooth = lut.map((_, v) => {
    let s = 0;
    let n = 0;
    for (let d = -2; d <= 2; d++) {
      const u = v + d;
      if (u >= 0 && u < 256) {
        s += lut[u];
        n++;
      }
    }
    return s / n;
  });
  for (let v = 1; v < 256; v++) smooth[v] = Math.max(smooth[v], smooth[v - 1]);
  return Uint8Array.from(smooth, v => Math.round(Math.min(255, Math.max(0, v))));
}

function fitGamma(c) {
  let best = { err: Infinity, gain: 1, gamma: 1 };
  for (let gamma = 0.6; gamma <= 2.0; gamma += 0.01) {
    for (let gain = 0.3; gain <= 1.2; gain += 0.005) {
      let err = 0;
      let n = 0;
      for (let v = 0; v < 256; v++) {
        if (!count[c][v]) continue;
        const pred = 255 * gain * Math.pow(v / 255, gamma);
        err += Math.abs(pred - med[c][v]) * count[c][v];
        n += count[c][v];
      }
      if (err / n < best.err) best = { err: err / n, gain, gamma };
    }
  }
  const lut = Uint8Array.from({ length: 256 }, (_, v) =>
    Math.round(Math.min(255, 255 * best.gain * Math.pow(v / 255, best.gamma))),
  );
  return { lut, gain: best.gain, gamma: best.gamma };
}

/** Mean absolute error of a set of three LUTs over the unmasked pixels. */
function mae(luts) {
  let err = 0;
  let n = 0;
  for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) {
      if (masked(x, y)) continue;
      const i = (y * W + x) * 3;
      for (let c = 0; c < 3; c++) err += Math.abs(luts[c][photo[i + c]] - mock.data[i + c]);
      n += 3;
    }
  }
  return err / n;
}

const gammaFit = [0, 1, 2].map(fitGamma);
const gammaLuts = gammaFit.map(g => g.lut);
const lutFit = [0, 1, 2].map(c => fitLut(c, gammaLuts[c]));
const errors = {
  lut: mae(lutFit),
  gamma: mae(gammaLuts),
  identity: mae([0, 1, 2].map(() => Uint8Array.from({ length: 256 }, (_, v) => v))),
};

const chosen = form ?? (errors.lut <= errors.gamma ? 'lut' : 'gamma');
const luts = chosen === 'lut' ? lutFit : gammaLuts;

console.log(`mean absolute error per channel value over the photograph regions:`);
console.log(
  `  no grade ${errors.identity.toFixed(2)} · lut ${errors.lut.toFixed(2)} · gamma ${errors.gamma.toFixed(2)}`,
);
console.log(
  `gamma/gain fit: ${['R', 'G', 'B'].map((n, c) => `${n} gain ${gammaFit[c].gain.toFixed(3)} gamma ${gammaFit[c].gamma.toFixed(2)}`).join(' · ')}`,
);
const knots = [0, 32, 64, 96, 128, 160, 192, 224, 255];
console.log(`lut knots (in → R/G/B out):`);
for (const v of knots)
  console.log(
    `  ${String(v).padStart(3)} → ${lutFit.map(l => String(l[v]).padStart(3)).join(' / ')}`,
  );
console.log(`chosen: ${chosen}`);

const full = await sharp(SOURCE).removeAlpha().raw().toBuffer({ resolveWithObject: true });
const out = Buffer.alloc(full.data.length);
for (let i = 0; i < full.data.length; i += 3) {
  for (let c = 0; c < 3; c++) out[i + c] = luts[c][full.data[i + c]];
}
const target = outArg ? path.resolve(outArg) : OUT;
await sharp(out, { raw: { width: full.info.width, height: full.info.height, channels: 3 } })
  .jpeg({ quality: 90, mozjpeg: true })
  .toFile(target);
console.log(`wrote ${path.relative(ROOT, target)} (${full.info.width} × ${full.info.height})`);
