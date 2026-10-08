// @vitest-environment node
/**
 * The contact editor's contract without the "Not shown on /contact" section (prompt 24).
 *
 * The postcode, the press inbox, the coordinates and the district / city / country / hours /
 * careers pairs are no longer edited: the form carries none of them, the submission REFUSES
 * them, and `toContactColumns` writes none — so a save leaves those columns as they are, and
 * the fields can come back without a migration (as prompt 23 did with the pictures).
 */
import { describe, expect, it } from 'vitest';
import {
  CONTACT_FORM_FIELDS,
  contactFormSchema,
  contactSubmissionSchema,
  toContactColumns,
  toContactFormValues,
} from '../contact-form';
import type { ContactRow } from '@/common/schemas/contact';

const REMOVED = [
  'postcode',
  'press',
  'lat',
  'lng',
  'districtEn',
  'districtFa',
  'cityEn',
  'cityFa',
  'countryEn',
  'countryFa',
  'hoursEn',
  'hoursFa',
  'careersEn',
  'careersFa',
];

const VALID = {
  email: 'studio@example.com',
  socialsEn: [],
  socialsFa: [],
  addressesEn: [],
  addressesFa: [],
  phones: [],
};

describe('the contact form without the hidden fields', () => {
  it('declares none of them, and binds none', () => {
    for (const key of REMOVED) {
      expect(Object.keys(contactFormSchema.shape)).not.toContain(key);
      expect(CONTACT_FORM_FIELDS as readonly string[]).not.toContain(key);
    }
    expect([...CONTACT_FORM_FIELDS].sort()).toEqual(Object.keys(contactFormSchema.shape).sort());
  });

  it('opens with none of them, whatever the stored row holds', () => {
    const row = {
      ...VALID,
      id: 1,
      postcode: '19899',
      press: 'press@example.com',
      lat: '35.8',
      lng: '51.4',
      districtEn: 'Tajrish',
      phone: '',
      phoneHref: '',
    } as unknown as ContactRow;
    const values = toContactFormValues(row);
    for (const key of REMOVED) expect(values).not.toHaveProperty(key);
  });

  it('REFUSES each of them on the submission — refused, not silently ignored', () => {
    expect(contactSubmissionSchema.safeParse(VALID).success).toBe(true);
    for (const key of REMOVED) {
      expect(contactSubmissionSchema.safeParse({ ...VALID, [key]: '' }).success).toBe(false);
    }
  });

  it('writes none of their columns, so a save leaves them exactly as they are', () => {
    const columns = toContactColumns(contactSubmissionSchema.parse(VALID));
    for (const key of REMOVED) expect(columns).not.toHaveProperty(key);
  });
});

/* Prompt 36: a map link and a map embed per address. */
describe('the address map fields', () => {
  const EMBED = 'https://www.google.com/maps/embed?pb=!1m18!1m12&hl=fa';
  const row = (over: Record<string, string>) => ({
    ...VALID,
    addressesEn: [{ label: 'Studio', text: 'Tajrish, Tehran', mapUrl: '', embed: '', ...over }],
    addressesFa: [{ label: 'آتلیه', text: 'تهران، تجریش', mapUrl: '', embed: '' }],
  });

  it('turns a pasted <iframe> snippet into its src, on the form and on the submission', () => {
    const snippet = `<iframe src="${EMBED.replace('&', '&amp;')}" width="600" height="450" style="border:0;" allowfullscreen="" loading="lazy"></iframe>`;
    for (const schema of [contactFormSchema, contactSubmissionSchema]) {
      const parsed = schema.parse(row({ embed: snippet }));
      expect(parsed.addressesEn[0]?.embed).toBe(EMBED);
    }
  });

  it('accepts a maps.app.goo.gl link and an embed src, and stores them as given', () => {
    const parsed = contactSubmissionSchema.parse(
      row({ mapUrl: 'https://maps.app.goo.gl/AbC123', embed: EMBED }),
    );
    expect(toContactColumns(parsed).addressesEn).toEqual([
      {
        label: 'Studio',
        text: 'Tajrish, Tehran',
        mapUrl: 'https://maps.app.goo.gl/AbC123',
        embed: EMBED,
      },
    ]);
  });

  it('refuses another host for the link and anything but a Google embed, on the list', () => {
    const link = contactFormSchema.safeParse(row({ mapUrl: 'https://example.com/place' }));
    expect(link.success).toBe(false);
    expect(link.error?.issues[0]?.path).toEqual(['addressesEn']);
    expect(link.error?.issues[0]?.message).toMatch(/Google Maps link/);

    const embed = contactFormSchema.safeParse(
      row({ embed: '<iframe src="https://evil.example/"></iframe>' }),
    );
    expect(embed.success).toBe(false);
    expect(embed.error?.issues[0]?.message).toMatch(/map embed/);
  });

  it('opens a stored row with its map fields', () => {
    const values = toContactFormValues({
      email: 'a@b.c',
      socialsEn: [],
      socialsFa: [],
      addressesEn: [{ label: '', text: 'x', mapUrl: 'https://maps.app.goo.gl/x', embed: EMBED }],
      addressesFa: [],
      phones: [],
    } as unknown as ContactRow);
    expect(values.addressesEn[0]).toEqual({
      label: '',
      text: 'x',
      mapUrl: 'https://maps.app.goo.gl/x',
      embed: EMBED,
    });
  });
});
