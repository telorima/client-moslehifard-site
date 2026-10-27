// @vitest-environment node
/**
 * The Persian faces (prompt 39): Vazirmatn sets the Persian site's text, Morabba only the
 * titles of works, and both stay off the English document.
 *
 * The root layout cannot be rendered here — it is an async Server Component that returns
 * `<html>` and imports `next/font`, which only the Next compiler resolves — so, like
 * `palette.test.ts`, this reads the SOURCES as text. The browser check that goes with it
 * (computed `font-family`, `document.fonts`, the network log of `/en`) is in AGENTS.md.
 */
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

const read = (path: string): string =>
  readFileSync(fileURLToPath(new URL(path, import.meta.url)), 'utf8');

const strip = (source: string): string => source.replace(/\/\*[\s\S]*?\*\//g, '');

const i18n = strip(read('../../common/styles/i18n.css'));
const fonts = read('../../common/styles/fonts.ts');
const layout = read('../[locale]/layout.tsx');
const notFound = read('../[locale]/(site)/not-found.tsx');

/** The first face — its `var(--f-x, "X")` — of a custom property declared in `html.is-fa`. */
function lead(token: string): string {
  const match = new RegExp(`${token}:\\s*(var\\([^)]*\\))`).exec(i18n);
  if (!match) throw new Error(`no ${token} in i18n.css`);
  return match[1]!.trim();
}

/** The options object passed to one `localFont(...)` export. */
function loader(name: string): string {
  const start = fonts.indexOf(`export const ${name} = localFont({`);
  if (start < 0) throw new Error(`no ${name} loader`);
  return fonts.slice(start, fonts.indexOf('\n});', start));
}

describe('the Persian faces', () => {
  it('sets Persian text in Vazirmatn and the titles of works in Morabba', () => {
    expect(lead('--f-sans')).toBe('var(--f-vazirmatn, "Vazirmatn")');
    expect(lead('--f-serif')).toBe('var(--f-vazirmatn, "Vazirmatn")');
    expect(lead('--f-title')).toBe('var(--f-morabba, "Morabba")');
  });

  it('falls through to Futura second, so a Latin run on a Persian page is Futura', () => {
    for (const token of ['--f-sans', '--f-serif', '--f-title']) {
      const stack = new RegExp(`${token}:([^;]+);`).exec(i18n)![1]!;
      // Index 3: the face's own `var(--x, "X")` splits in two at its comma, then its bare name.
      expect(stack.split(',').map(part => part.trim())[3]).toBe('var(--f-futura');
    }
  });

  it('gives Morabba to the three work-title classes and not to the 404 title', () => {
    const rule = /([^{}]+)\{\s*font-family:\s*var\(--f-title\);\s*\}/.exec(i18n);
    expect(rule).not.toBeNull();
    const selectors = rule![1]!.split(',').map(part => part.trim());
    expect(selectors).toEqual([
      'html.is-fa .card__title',
      'html.is-fa .detail__title:not(.detail__title--plain)',
      'html.is-fa .lbx-aside__title',
    ]);
    expect(notFound).toContain('className="detail__title detail__title--plain"');
  });

  it('loads both Persian faces unpreloaded and fenced to the Arabic block', () => {
    for (const name of ['vazirmatn', 'morabba']) {
      const options = loader(name);
      expect(options).toContain('preload: false');
      expect(options).toContain('adjustFontFallback: false');
      expect(options).toContain("value: 'U+0600-06FF, U+200C-200D, U+FB50-FDFF, U+FE70-FEFF'");
    }
    expect(loader('vazirmatn')).toContain("weight: '100 900'");
    expect(loader('futura')).toContain('preload: true');
  });

  it('puts both Persian variables on the Persian <html> only', () => {
    const match = /className=\{\s*rtl\s*\?\s*`([^`]+)`\s*:\s*`([^`]+)`\s*\}/.exec(layout);
    expect(match).not.toBeNull();
    expect(match![1]).toBe('${futura.variable} is-fa ${vazirmatn.variable} ${morabba.variable}');
    // Prompt 41: the English document also carries the front page's display serif, and
    // still neither Persian variable.
    expect(match![2]).toBe('${futura.variable} ${marcellus.variable}');
  });
});
