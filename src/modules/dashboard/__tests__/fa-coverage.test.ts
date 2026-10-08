// @vitest-environment node
//
// src/modules/dashboard/__tests__/fa-coverage.test.ts
/**
 * THE PERSIAN DASHBOARD IS COMPLETE, and stays so.
 *
 * The dashboard's catalog is keyed by its English (`../i18n/translate.ts` says why), so the
 * compiler cannot see a missing Persian string the way it sees a missing path key. This file
 * is that check instead:
 *
 *  1. Every literal passed to `tr('…')` anywhere in the dashboard has a Persian entry.
 *  2. Every string the dashboard translates out of DATA — section names, field labels, the
 *     axis kinds, `mapError`'s defaults — has one too. (The axis NAMES are rows since prompt
 *     24, with their own Persian label column, so they are data the owner translates.)
 *  3. Every fixed message a dashboard schema can put under a field has one.
 *  4. Every Persian entry keeps the `{placeholders}` of its English, or `tr` would print a
 *     raw `{name}` or drop a value.
 *
 * And it pins the translator's own behaviour: English is untouched, a miss falls back to
 * English, numbers in `vars` are shaped, and the value-carrying messages are matched.
 */
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { DEFAULT_BY_STATUS, GENERIC_MESSAGE } from '@/common/errors/messages';
import { DASHBOARD_AREAS } from '../lib/areas';
import { FA } from '../i18n/fa';
import { createDashboardIntl } from '../i18n/translate';
import { PROJECT_LOCALE_FIELDS } from '../schemas/project-form';
import { DESIGN_WORK_LOCALE_FIELDS } from '../schemas/design-work-form';
import { MEDIA_LOCALE_FIELDS } from '../schemas/media-form';
import { FILTER_AXIS_KINDS } from '../schemas/filter-axis-form';

const ROOTS = ['src/modules/dashboard', 'src/app/(dashboard)'];

function sourceFiles(dir: string): string[] {
  return readdirSync(dir).flatMap(entry => {
    const path = join(dir, entry);
    if (statSync(path).isDirectory()) return entry === '__tests__' ? [] : sourceFiles(path);
    return /\.tsx?$/.test(entry) ? [path] : [];
  });
}

/** Comments name `tr('…')` in prose; only code counts. */
const stripComments = (source: string) =>
  source.replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '');

const unquote = (literal: string) => literal.replace(/\\'/g, "'");

/**
 * `tr('text'` and `tr(cond ? 'a' : 'b'`. The condition may not contain a quote, which keeps
 * a `?` INSIDE a literal ("Delete {name}?") from being read as a ternary.
 */
const TR_CALL = /\btr\(\s*(?:[^'"`()]*?\?\s*)?'((?:\\.|[^'\\])*)'(?:\s*:\s*'((?:\\.|[^'\\])*)')?/g;

function trLiterals(): Array<{ file: string; text: string }> {
  return ROOTS.flatMap(sourceFiles).flatMap(file => {
    const code = stripComments(readFileSync(file, 'utf8'));
    return [...code.matchAll(TR_CALL)].flatMap(match =>
      [match[1], match[2]]
        .filter((text): text is string => text !== undefined)
        .map(text => ({ file, text: unquote(text) })),
    );
  });
}

/** The fixed messages a dashboard schema writes: `.min(1, '…')`, `message: '…'`, … */
function schemaMessages(): string[] {
  const dir = 'src/modules/dashboard/schemas';
  const call = /\.(?:min|max|regex|refine|length)\([^;]*?,\s*'((?:\\.|[^'\\])+)'\s*\)/g;
  const zodEmail = /z\.email\(\s*'((?:\\.|[^'\\])+)'\s*\)/g;
  const message = /message:\s*'((?:\\.|[^'\\])+)'/g;
  return readdirSync(dir)
    .filter(entry => entry.endsWith('.ts'))
    .flatMap(entry => {
      const code = stripComments(readFileSync(join(dir, entry), 'utf8'));
      return [call, zodEmail, message].flatMap(pattern =>
        [...code.matchAll(pattern)].map(match => unquote(match[1]!)),
      );
    });
}

const placeholders = (text: string) => [...text.matchAll(/\{(\w+)\}/g)].map(m => m[1]).sort();

const missing = (texts: readonly string[]) => [...new Set(texts)].filter(text => !(text in FA));

describe('the Persian dashboard catalog', () => {
  it('translates every literal the dashboard passes to tr()', () => {
    const literals = trLiterals();
    // A regression guard on the scanner itself: an empty scan would pass vacuously.
    expect(literals.length).toBeGreaterThan(200);
    const absent = literals.filter(({ text }) => !(text in FA));
    expect(absent.map(({ file, text }) => `${file}: ${text}`)).toEqual([]);
  });

  it('translates every label the dashboard reads out of data', () => {
    const fromData = [
      ...DASHBOARD_AREAS.flatMap(area => [area.label, area.summary]),
      // The axis editor's kind select (prompt 24).
      ...FILTER_AXIS_KINDS.map(kind => kind.label),
      ...[PROJECT_LOCALE_FIELDS, DESIGN_WORK_LOCALE_FIELDS, MEDIA_LOCALE_FIELDS].flatMap(fields =>
        fields.map(field => field.label),
      ),
      // The repeatable-row columns (`DesignWorkForm`, `MediaForm`, `ContactForm`).
      'Key',
      'Value',
      'Platform',
      'Handle',
      // ContactForm's list columns since prompt 23, and the subject its
      // `requireTranslatedList` names.
      'Link',
      'Label',
      'Address',
      'Display',
      'Dial number',
      'addresses',
      // AboutForm's co-founder columns and the subject its `requireTranslatedList` names
      // (prompt 35).
      'Biography',
      'Portrait description',
      'co-founders',
      // `RecordForm`'s defaults.
      'Save',
      'Saved.',
    ];
    expect(missing(fromData)).toEqual([]);
  });

  it('translates every message mapError can produce', () => {
    expect(missing([...Object.values(DEFAULT_BY_STATUS), GENERIC_MESSAGE])).toEqual([]);
  });

  it('translates every fixed message the dashboard schemas write', () => {
    const messages = schemaMessages();
    expect(messages.length).toBeGreaterThan(10);
    expect(missing(messages)).toEqual([]);
  });

  it('keeps every placeholder of the English in the Persian', () => {
    const broken = Object.entries(FA).filter(
      ([english, persian]) =>
        JSON.stringify(placeholders(english)) !== JSON.stringify(placeholders(persian)),
    );
    expect(broken).toEqual([]);
  });
});

describe('createDashboardIntl', () => {
  const en = createDashboardIntl('en');
  const fa = createDashboardIntl('fa');

  it('leaves English as written, filling placeholders', () => {
    expect(en.tr('Delete {name}?', { name: 'Sarv Residence' })).toBe('Delete Sarv Residence?');
    expect(en.isRTL).toBe(false);
  });

  it('translates to Persian and shapes the numbers it is given', () => {
    expect(fa.tr('Sign in')).toBe('ورود');
    expect(fa.tr('{total} projects', { total: 24 })).toBe('۲۴ پروژه');
    expect(fa.isRTL).toBe(true);
  });

  it('falls back to the English for a string it has no entry for', () => {
    expect(fa.tr('A sentence nobody translated.')).toBe('A sentence nobody translated.');
  });

  it('translates a message that carries a value, including the word inside it', () => {
    expect(fa.tr('Image 3 needs a Persian description.')).toBe('تصویر 3 به توضیح فارسی نیاز دارد.');
    expect(
      fa.tr(
        'Add the team in Persian too. It is no longer copied from the English list on save, so leaving this empty publishes a Persian page without it.',
      ),
    ).toMatch(/^تیم /);
  });

  it('keeps the digits written in a message Latin, since they are examples to type', () => {
    expect(fa.tr('Enter a decimal, e.g. 35.8112.')).toContain('35.8112');
  });
});
