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
import {
  contactRowSchema,
  contactUpdateSchema,
  mapEmbedSrc,
  toEmbedSrc,
  toLocaleContact,
  type ContactRow,
} from '../contact';

const LISTS = {
  addresses_en: contactRowSchema.shape.addressesEn,
  addresses_fa: contactRowSchema.shape.addressesFa,
  phones: contactRowSchema.shape.phones,
};

const GOOD = {
  addresses_en: { label: 'Architecture studio', text: 'Tajrish, Tehran', mapUrl: '', embed: '' },
  addresses_fa: { label: 'آتلیه معماری', text: 'تهران، تجریش', mapUrl: '', embed: '' },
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
    ).toEqual([{ label: '', text: 'تهران، تجریش', mapUrl: '', embed: '' }]);
  });
});

/* Prompt 36: `mapUrl` and `embed` are keys INSIDE the stored items, so every item written
   before them lacks both. */
describe('contact.addresses_* map keys (prompt 36)', () => {
  const MAP = 'https://maps.app.goo.gl/AbCdEf123';
  const EMBED = 'https://www.google.com/maps/embed?pb=!1m18!1m12!1m3!1d3236';

  it('read an item stored without them with both as empty', () => {
    const column = contactRowSchema.shape.addressesEn;
    expect(column.parse(JSON.stringify([{ label: 'Studio', text: 'Tajrish, Tehran' }]))).toEqual([
      { label: 'Studio', text: 'Tajrish, Tehran', mapUrl: '', embed: '' },
    ]);
  });

  it('read a stored link and embed back', () => {
    const column = contactRowSchema.shape.addressesFa;
    const item = { label: 'آتلیه', text: 'تهران', mapUrl: MAP, embed: EMBED };
    expect(column.parse(JSON.stringify([item]))).toEqual([item]);
  });

  it('read a link or an embed that is not Google Maps as empty, and keep the address', () => {
    const column = contactRowSchema.shape.addressesEn;
    const stored = [
      { label: '', text: 'x', mapUrl: 'https://evil.example/', embed: 'javascript:1' },
    ];
    expect(column.parse(JSON.stringify(stored))).toEqual([
      { label: '', text: 'x', mapUrl: '', embed: '' },
    ]);
  });

  const write = contactUpdateSchema.shape.addressesEn.unwrap();
  const address = (over: Record<string, string>) => [
    { label: '', text: 'Tajrish, Tehran', mapUrl: '', embed: '', ...over },
  ];

  it('write: accept a maps.app.goo.gl link, a google.com/maps link and an embed src', () => {
    expect(write.safeParse(address({ mapUrl: MAP })).success).toBe(true);
    expect(
      write.safeParse(address({ mapUrl: 'https://www.google.com/maps/place/x' })).success,
    ).toBe(true);
    expect(write.safeParse(address({ embed: EMBED })).success).toBe(true);
  });

  it('write: refuse another host, http, an iframe snippet and a non-embed google URL', () => {
    expect(write.safeParse(address({ mapUrl: 'https://example.com/maps' })).success).toBe(false);
    expect(write.safeParse(address({ mapUrl: 'http://maps.app.goo.gl/x' })).success).toBe(false);
    expect(write.safeParse(address({ embed: `<iframe src="${EMBED}"></iframe>` })).success).toBe(
      false,
    );
    expect(write.safeParse(address({ embed: 'https://www.google.com/maps?q=x' })).success).toBe(
      false,
    );
    expect(
      write.safeParse(address({ embed: 'https://www.google.com.evil.example/maps/embed' })).success,
    ).toBe(false);
  });
});

describe('toEmbedSrc and mapEmbedSrc (prompt 36)', () => {
  const EMBED = 'https://www.google.com/maps/embed?pb=!1m18&hl=fa';

  it('reduces Google’s iframe snippet to its src, decoding &amp;', () => {
    const snippet = `<iframe src="${EMBED.replace('&', '&amp;')}" width="600" height="450" style="border:0;" allowfullscreen="" loading="lazy" referrerpolicy="no-referrer-when-downgrade"></iframe>`;
    expect(toEmbedSrc(snippet)).toBe(EMBED);
    expect(toEmbedSrc(`  ${EMBED}  `)).toBe(EMBED);
  });

  it('maps an address to its embed, else to a search for its text', () => {
    expect(mapEmbedSrc({ text: 'Tajrish, Tehran', embed: EMBED })).toBe(EMBED);
    expect(mapEmbedSrc({ text: 'تهران، تجریش', embed: '' })).toBe(
      `https://www.google.com/maps?q=${encodeURIComponent('تهران، تجریش')}&output=embed`,
    );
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
