/**
 * The `about` singleton (prompt 35). The ban at the foot of AGENTS.md, pinned per column:
 * every read tolerates NULL, an ABSENT key and junk, because a row a hand-run statement
 * wrote — or a column a later migration adds — must never blank `/about`. And the write is
 * exact.
 */
import { describe, expect, it } from 'vitest';
import {
  aboutRowSchema,
  aboutWriteSchema,
  toLocaleAbout,
  toParagraphs,
  type AboutWrite,
} from '../about';

const PATH = '2026/10/0123456789abcdef0123456789abcdef.jpg';

const TEXT_COLUMNS = [
  'leadEn',
  'leadFa',
  'disciplinesEn',
  'disciplinesFa',
  'basedEn',
  'basedFa',
  'profileHeadingEn',
  'profileHeadingFa',
  'nameEn',
  'nameFa',
  'roleEn',
  'roleFa',
  'bioEn',
  'bioFa',
  'portraitAltEn',
  'portraitAltFa',
] as const;

const stamps = { id: 1, createdAt: new Date(0), updatedAt: new Date(0) };

describe('aboutRowSchema — read tolerant, per column', () => {
  it.each(TEXT_COLUMNS)('reads %s as "" when NULL or absent', column => {
    const shape = aboutRowSchema.shape[column];
    expect(shape.parse(null)).toBe('');
    expect(shape.parse(undefined)).toBe('');
    expect(shape.parse('kept')).toBe('kept');
  });

  it('reads portraitImage as null when NULL, absent or not an upload path', () => {
    const shape = aboutRowSchema.shape.portraitImage;
    expect(shape.parse(null)).toBeNull();
    expect(shape.parse(undefined)).toBeNull();
    expect(shape.parse('../../etc/passwd')).toBeNull();
    expect(shape.parse(PATH)).toBe(PATH);
  });

  it.each(['cofoundersEn', 'cofoundersFa'] as const)(
    'reads %s as [] when NULL, junk or not a list, and drops a malformed item only',
    column => {
      const shape = aboutRowSchema.shape[column];
      expect(shape.parse(null)).toEqual([]);
      expect(shape.parse('{not json')).toEqual([]);
      expect(shape.parse('{"name":"x"}')).toEqual([]);
      const list = shape.parse(
        JSON.stringify([
          { name: 'Nima', role: 'Architect', bio: 'Bio.', image: PATH, imageAlt: 'Nima' },
          { role: 'no name' },
          // Written before a key existed: the absent image and description are tolerated.
          { name: 'Leila', role: '', bio: '' },
        ]),
      );
      expect(list.map(item => item.name)).toEqual(['Nima', 'Leila']);
      expect(list[1]).toMatchObject({ image: null, imageAlt: '' });
    },
  );

  it('parses a whole row that holds nothing but its id and stamps', () => {
    const row = aboutRowSchema.parse(stamps);
    expect(row.leadEn).toBe('');
    expect(row.portraitImage).toBeNull();
    expect(row.cofoundersFa).toEqual([]);
  });
});

describe('toLocaleAbout', () => {
  const row = aboutRowSchema.parse({
    ...stamps,
    leadEn: 'Lead',
    leadFa: 'آغاز',
    bioEn: 'First paragraph.\nSame paragraph.\n\n  \n\nSecond paragraph.\n\n',
    bioFa: '',
    portraitImage: PATH,
    portraitAltEn: 'A portrait',
    portraitAltFa: '',
    cofoundersEn: JSON.stringify([
      { name: 'Nima', role: 'Architect', bio: 'One.\n\nTwo.', image: PATH, imageAlt: 'Nima' },
    ]),
    cofoundersFa: JSON.stringify([
      { name: 'نیما', role: 'معمار', bio: 'یک.', image: PATH, imageAlt: '' },
    ]),
  });

  it('picks the locale and splits the biography into paragraphs on blank lines', () => {
    const en = toLocaleAbout(row, 'en');
    expect(en.lead).toBe('Lead');
    expect(en.bio).toEqual(['First paragraph.\nSame paragraph.', 'Second paragraph.']);
    expect(toLocaleAbout(row, 'fa').lead).toBe('آغاز');
    expect(toLocaleAbout(row, 'fa').bio).toEqual([]);
  });

  it('resolves the portrait only where it is described in that language', () => {
    expect(toLocaleAbout(row, 'en').portrait).toMatchObject({ path: PATH, alt: 'A portrait' });
    expect(toLocaleAbout(row, 'fa').portrait).toBeNull();
  });

  it('maps the co-founders, with their image only where it is described', () => {
    expect(toLocaleAbout(row, 'en').cofounders).toEqual([
      {
        name: 'Nima',
        role: 'Architect',
        bio: ['One.', 'Two.'],
        image: { path: PATH, alt: 'Nima', width: null, height: null },
      },
    ]);
    expect(toLocaleAbout(row, 'fa').cofounders[0]).toMatchObject({ name: 'نیما', image: null });
  });

  it('splits Windows line breaks too', () => {
    expect(toParagraphs('a\r\n\r\nb')).toEqual(['a', 'b']);
  });
});

describe('aboutWriteSchema — exact', () => {
  const VALID: AboutWrite = {
    leadEn: '',
    leadFa: '',
    disciplinesEn: '',
    disciplinesFa: '',
    basedEn: '',
    basedFa: '',
    profileHeadingEn: '',
    profileHeadingFa: '',
    nameEn: '',
    nameFa: '',
    roleEn: '',
    roleFa: '',
    bioEn: '',
    bioFa: '',
    portraitImage: null,
    portraitAltEn: null,
    portraitAltFa: null,
    cofoundersEn: [],
    cofoundersFa: [],
  };

  it('accepts a whole record', () => {
    expect(aboutWriteSchema.safeParse(VALID).success).toBe(true);
  });

  it('refuses an unknown key, on the record and on a co-founder', () => {
    expect(aboutWriteSchema.safeParse({ ...VALID, born: '1980' }).success).toBe(false);
    const cofounder = { name: 'N', role: '', bio: '', image: null, imageAlt: '', born: '1980' };
    expect(aboutWriteSchema.safeParse({ ...VALID, cofoundersEn: [cofounder] }).success).toBe(false);
  });

  it('refuses a co-founder photograph without a description', () => {
    const cofounder = { name: 'N', role: '', bio: '', image: PATH, imageAlt: ' ' };
    expect(aboutWriteSchema.safeParse({ ...VALID, cofoundersFa: [cofounder] }).success).toBe(false);
    expect(
      aboutWriteSchema.safeParse({ ...VALID, cofoundersFa: [{ ...cofounder, imageAlt: 'N' }] })
        .success,
    ).toBe(true);
  });

  it('refuses a portrait without a description in both languages', () => {
    const portrait = { ...VALID, portraitImage: PATH, portraitAltEn: 'A', portraitAltFa: null };
    expect(aboutWriteSchema.safeParse(portrait).success).toBe(false);
    expect(aboutWriteSchema.safeParse({ ...portrait, portraitAltFa: 'ب' }).success).toBe(true);
  });

  it('refuses a co-founder with no name', () => {
    const cofounder = { name: '', role: '', bio: '', image: null, imageAlt: '' };
    expect(aboutWriteSchema.safeParse({ ...VALID, cofoundersEn: [cofounder] }).success).toBe(false);
  });
});
