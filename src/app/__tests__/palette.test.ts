// @vitest-environment node
/**
 * The colour tokens in `globals.css` (prompt 36): every text and control token meets its
 * contrast target on the page ground AND on the darkest surface it can sit on (`--s-4`, the
 * input well), in both themes; and `@theme` and `:root` agree. ~~The business card's sage is
 * a surface in the light theme and the accent in the dark.~~ Since prompt 38 the surfaces,
 * accents and rules are zero-chroma in both themes, and `--sage` is kept for the dark logo.
 *
 * It reads the stylesheet as TEXT, so a token changed without its ratio being re-checked
 * fails here rather than in a reader's eyes. WCAG 2 relative luminance; no dependency.
 */
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

const css = readFileSync(fileURLToPath(new URL('../globals.css', import.meta.url)), 'utf8');

/** The declarations of the first block whose opening line is exactly `selector {`. */
function block(selector: string): Map<string, string> {
  const start = css.indexOf(`\n${selector} {`);
  if (start < 0) throw new Error(`no block ${selector}`);
  const end = css.indexOf('\n}', start);
  const body = css.slice(start, end).replace(/\/\*[\s\S]*?\*\//g, '');
  const tokens = new Map<string, string>();
  for (const match of body.matchAll(/(--[\w-]+):\s*([^;]+);/g)) {
    tokens.set(match[1]!, match[2]!.trim());
  }
  return tokens;
}

const theme = block('@theme');
const dark = block(':root');
const light = new Map([...dark, ...block("html[data-theme='light']")]);

type Rgb = readonly [number, number, number];

function parse(value: string): { rgb: Rgb; alpha: number } {
  const hex = /^#([0-9a-f]{6})$/i.exec(value);
  if (hex) {
    const n = Number.parseInt(hex[1]!, 16);
    return { rgb: [(n >> 16) & 255, (n >> 8) & 255, n & 255], alpha: 1 };
  }
  const rgba = /^rgba\((\d+),\s*(\d+),\s*(\d+),\s*([\d.]+)\)$/.exec(value);
  if (rgba) {
    return { rgb: [Number(rgba[1]), Number(rgba[2]), Number(rgba[3])], alpha: Number(rgba[4]) };
  }
  throw new Error(`not a colour: ${value}`);
}

/** A token's colour as painted over `ground` (rules are translucent). */
function paint(tokens: Map<string, string>, name: string, ground: Rgb): Rgb {
  const value = tokens.get(name);
  if (!value) throw new Error(`missing ${name}`);
  const { rgb, alpha } = parse(value);
  return rgb.map((c, i) => Math.round(c * alpha + ground[i]! * (1 - alpha))) as unknown as Rgb;
}

function luminance(rgb: Rgb): number {
  const [r, g, b] = rgb.map(c => {
    const v = c / 255;
    return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
  }) as [number, number, number];
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

function ratio(a: Rgb, b: Rgb): number {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x) as [number, number];
  return (hi + 0.05) / (lo + 0.05);
}

/** Token, target. 4.5 for text, 3 for the dim key step, the focus ring and `--rule-hi`. */
const TARGETS: ReadonlyArray<readonly [string, number]> = [
  ['--t-hi', 4.5],
  ['--t-md', 4.5],
  ['--t-lo', 4.5],
  ['--t-xlo', 3],
  ['--a-1', 3],
  ['--a-2', 4.5],
  ['--danger', 4.5],
  ['--rule-hi', 3],
];

describe.each([
  ['dark', dark],
  ['light', light],
] as const)('the %s theme', (_name, tokens) => {
  const grounds = ['--s-0', '--s-4'].map(name => [name, parse(tokens.get(name)!).rgb] as const);

  it.each(TARGETS)('%s meets %s:1 on --s-0 and on --s-4', (token, target) => {
    for (const [, ground] of grounds) {
      expect(ratio(paint(tokens, token, ground), ground)).toBeGreaterThanOrEqual(target);
    }
  });

  it('keeps every text step at AA on the page ground', () => {
    const ground = parse(tokens.get('--s-0')!).rgb;
    expect(ratio(paint(tokens, '--t-xlo', ground), ground)).toBeGreaterThanOrEqual(4.5);
  });

  it('steps the surfaces in one direction', () => {
    const lums = [0, 1, 2, 3, 4].map(i => luminance(parse(tokens.get(`--s-${i}`)!).rgb));
    const sorted = [...lums].sort((a, b) => a - b);
    expect(lums).toEqual(_name === 'dark' ? sorted : [...sorted].reverse());
  });
});

describe('black and white (prompt 38)', () => {
  const chroma = (value: string) => {
    const [r, g, b] = parse(value).rgb;
    return Math.max(r, g, b) - Math.min(r, g, b);
  };
  const NEUTRAL = [
    '--s-0',
    '--s-1',
    '--s-2',
    '--s-3',
    '--s-4',
    '--a-1',
    '--a-2',
    '--a-glow',
    '--rule',
    '--rule-md',
    '--rule-hi',
  ];

  it.each(NEUTRAL)('%s has zero chroma in both themes', name => {
    expect(chroma(dark.get(name)!)).toBe(0);
    expect(chroma(light.get(name)!)).toBe(0);
  });

  // The dark `--row-hover` is `panel.css:440`'s own literal, which paints there whatever the
  // token says; the token is only read by the light theme's restatement (`route.css`).
  it('--row-hover has zero chroma in the light theme', () => {
    expect(chroma(light.get('--row-hover')!)).toBe(0);
  });

  it('keeps the card sage as a token, the same in both themes, for the dark logo alone', () => {
    expect(dark.get('--sage')).toBe('#d0d3c0');
    expect(theme.get('--color-sage')).toBe('#d0d3c0');
    expect(block("html[data-theme='light']").has('--sage')).toBe(false);
    // Nothing else in the palette is the sage any more.
    for (const [name, value] of [...dark, ...block("html[data-theme='light']")]) {
      if (name === '--sage') continue;
      expect(value.toLowerCase(), name).not.toBe('#d0d3c0');
    }
  });
});

describe('the two declarations agree', () => {
  const colours = [...theme.keys()].filter(
    name => name.startsWith('--color-') && !name.includes('on-image'),
  );

  it.each(colours)('@theme %s equals its :root twin', name => {
    const raw = `--${name.slice('--color-'.length)}`;
    expect(dark.get(raw)).toBe(theme.get(name));
  });

  it('the light block restates every colour it changes under both names', () => {
    const own = block("html[data-theme='light']");
    for (const [name, value] of own) {
      if (!name.startsWith('--color-')) continue;
      expect(own.get(`--${name.slice('--color-'.length)}`)).toBe(value);
    }
  });
});
