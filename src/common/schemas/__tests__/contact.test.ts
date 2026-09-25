// @vitest-environment node
/**
 * THE CONTACT PAGE'S NEW LISTS (prompt 23) TOLERATE THE ROW THAT PREDATES THEM — per column,
 * by name.
 *
 * Migration 0007 added `addresses_en`, `addresses_fa` and `phones` with no default, so the
 * one existing row holds NULL in all three; and every social stored before this prompt has
 * no `url` key. That is the ban at the foot of AGENTS.md — a read schema that rejects either
 * blanks a section of `/contact` with all four gate commands green — so each column's own
 * leaf in `contactRowSchema` is asserted here, the way `credit.test.ts` pins `credits`.
 */
import { describe, expect, it } from 'vitest';
import { contactRowSchema, toLocaleContact, type ContactRow } from '../contact';

const LISTS = {
  addresses_en: contactRowSchema.shape.addressesEn,
  addresses_fa: contactRowSchema.shape.addressesFa,
  phones: contactRowSchema.shape.phones,
};

const GOOD = {
  addresses_en: { label: 'Architecture studio', text: 'Tajrish, Tehran' },
  addresses_fa: { label: 'آتلیه معماری', text: 'تهران، تجریش' },
  phones: { display: '021-22730054', href: '+982122730054' },
} as const;

describe.each(Object.entries(LISTS))('contact.%s', (name, column) => {
  const good = GOOD[name as keyof typeof GOOD];

  it('reads NULL — the row that predates the column — as an empty list', () => {
    expect(column.parse(null)).toEqual([]);
  });

  it('reads unparseable JSON and a non-array as an empty list', () => {
    expect(column.parse('{not json')).toEqual([]);
    expect(column.parse('{"a":1}')).toEqual([]);
  });

  it('drops a malformed item and KEEPS its siblings', () => {
    const stored = JSON.stringify([good, { nonsense: true }, 7, good]);
    expect(column.parse(stored)).toEqual([good, good]);
  });

  it('reads a stored list back', () => {
    expect(column.parse(JSON.stringify([good]))).toEqual([good]);
  });
});

describe('contact.addresses_* items', () => {
  it('read a MISSING label as empty, and drop an item with no text', () => {
    const column = contactRowSchema.shape.addressesFa;
    expect(
      column.parse(JSON.stringify([{ text: 'تهران، تجریش' }, { label: 'x', text: '' }])),
    ).toEqual([{ label: '', text: 'تهران، تجریش' }]);
  });
});

describe('contact.phones items', () => {
  it('drop a number nobody could dial', () => {
    const column = contactRowSchema.shape.phones;
    expect(
      column.parse(JSON.stringify([{ display: '0912', href: 'call me' }, GOOD.phones])),
    ).toEqual([GOOD.phones]);
  });
});

describe.each([
  ['socials_en', contactRowSchema.shape.socialsEn],
  ['socials_fa', contactRowSchema.shape.socialsFa],
])('contact.%s — the `url` key added in prompt 23', (_name, column) => {
  it('reads every social stored BEFORE the key existed, with the url empty', () => {
    const stored = JSON.stringify([{ name: 'Instagram', handle: '@m.moslehifard' }]);
    expect(column.parse(stored)).toEqual([
      { name: 'Instagram', handle: '@m.moslehifard', url: '' },
    ]);
  });

  it('reads a stored url back', () => {
    const social = {
      name: 'Instagram',
      handle: '@m.moslehifard',
      url: 'https://instagram.com/m.moslehifard',
    };
    expect(column.parse(JSON.stringify([social]))).toEqual([social]);
  });
});

describe('toLocaleContact', () => {
  const row = {
    addressesEn: [GOOD.addresses_en],
    addressesFa: [GOOD.addresses_fa],
    phones: [GOOD.phones],
    socialsEn: [],
    socialsFa: [],
    galleryEn: [],
    galleryFa: [],
  } as unknown as ContactRow;

  it('picks the addresses in the rendered locale and shares the phones', () => {
    expect(toLocaleContact(row, 'fa').addresses).toEqual([GOOD.addresses_fa]);
    expect(toLocaleContact(row, 'en').addresses).toEqual([GOOD.addresses_en]);
    expect(toLocaleContact(row, 'fa').phones).toEqual([GOOD.phones]);
    expect(toLocaleContact(row, 'en').phones).toEqual([GOOD.phones]);
  });
});
