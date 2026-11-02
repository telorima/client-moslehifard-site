/**
 * The "Front page background" form (prompt 46): a stored path round-trips, `''` saves as
 * NULL (the shipped photograph), and the form and submission schemas judge every payload the
 * same way — `schema-agreement.test.ts`'s rule, asserted here for this pair — except that
 * only the submission refuses an unknown key.
 */
import { describe, expect, it } from 'vitest';
import { homeBackdropRowSchema } from '@/common/schemas/home-backdrop';
import {
  EMPTY_HOME_BACKDROP_FORM,
  HOME_BACKDROP_FORM_FIELDS,
  homeBackdropFormSchema,
  homeBackdropSubmissionSchema,
  toHomeBackdropColumns,
  toHomeBackdropFormValues,
} from '../home-backdrop-form';

const NIGHT = '2026/11/0123456789abcdef0123456789abcdef.png';
const DAY = '2026/11/fedcba9876543210fedcba9876543210.jpg';
const row = (nightImage: string | null, dayImage: string | null) =>
  homeBackdropRowSchema.parse({
    id: 1,
    nightImage,
    dayImage,
    createdAt: new Date(0),
    updatedAt: new Date(0),
  });

describe('toHomeBackdropFormValues', () => {
  it('opens empty with no row', () => {
    expect(toHomeBackdropFormValues(null)).toEqual(EMPTY_HOME_BACKDROP_FORM);
  });

  it('holds NULL as "" and a path as itself', () => {
    expect(toHomeBackdropFormValues(row(NIGHT, null))).toEqual({ nightImage: NIGHT, dayImage: '' });
  });
});

describe('the round trip', () => {
  it('saves a stored row back unchanged', () => {
    const values = toHomeBackdropFormValues(row(NIGHT, DAY));
    const parsed = homeBackdropSubmissionSchema.parse(values);
    expect(toHomeBackdropColumns(parsed)).toEqual({ nightImage: NIGHT, dayImage: DAY });
  });

  it('saves an empty field as NULL — the shipped photograph', () => {
    const parsed = homeBackdropSubmissionSchema.parse({ nightImage: '', dayImage: DAY });
    expect(toHomeBackdropColumns(parsed)).toEqual({ nightImage: null, dayImage: DAY });
  });
});

describe('the two schemas agree', () => {
  const cases: Array<[string, unknown]> = [
    ['both empty', EMPTY_HOME_BACKDROP_FORM],
    ['both uploads', { nightImage: NIGHT, dayImage: DAY }],
    ['a traversal path', { nightImage: '../../etc/passwd', dayImage: '' }],
    ['a shipped public file', { nightImage: '', dayImage: '/home/landing.webp' }],
    ['a missing key', { nightImage: NIGHT }],
    ['a null instead of ""', { nightImage: null, dayImage: '' }],
  ];

  for (const [name, payload] of cases) {
    it(`judges ${name} the same way`, () => {
      const form = homeBackdropFormSchema.safeParse(payload).success;
      const submission = homeBackdropSubmissionSchema.safeParse(payload).success;
      expect(form).toBe(submission);
    });
  }

  it('only the submission refuses an unknown key', () => {
    const payload = { ...EMPTY_HOME_BACKDROP_FORM, nightAltEn: 'a house' };
    expect(homeBackdropFormSchema.safeParse(payload).success).toBe(true);
    expect(homeBackdropSubmissionSchema.safeParse(payload).success).toBe(false);
  });

  it('lists exactly the two fields', () => {
    expect([...HOME_BACKDROP_FORM_FIELDS].sort()).toEqual(['dayImage', 'nightImage']);
  });
});
