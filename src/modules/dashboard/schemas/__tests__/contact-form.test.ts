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
