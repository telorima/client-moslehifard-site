/**
 * The About editor's defaults (prompt 35): the form opens showing what `/about` shows — the
 * catalog's wording per language — a stored value wins over it, and the Persian default is
 * the Persian catalog's, never the English value. And the save copies a co-founder's
 * photograph from the English list to the Persian one by index, and nothing else.
 */
import { describe, expect, it } from 'vitest';
import { getIntl } from '@/common/i18n';
import { aboutRowSchema, type AboutRow } from '@/common/schemas/about';
import {
  ABOUT_LOCALE_FIELDS,
  aboutFormSchema,
  aboutSubmissionSchema,
  toAboutColumns,
  toAboutFormValues,
  type AboutFallbacks,
} from '../about-form';

const PATH = '2026/10/0123456789abcdef0123456789abcdef.jpg';

/** What the dashboard route builds, from the two catalogs. */
function catalogFallbacks(): AboutFallbacks {
  const en = getIntl('en').t;
  const fa = getIntl('fa').t;
  return {
    leadEn: en('about.lead'),
    leadFa: fa('about.lead'),
    disciplinesEn: en('about.disciplineList'),
    disciplinesFa: fa('about.disciplineList'),
    basedEn: en('ui.tehran'),
    basedFa: fa('ui.tehran'),
    profileHeadingEn: en('about.profile'),
    profileHeadingFa: fa('about.profile'),
    nameEn: en('about.name'),
    nameFa: fa('about.name'),
    roleEn: en('about.role'),
    roleFa: fa('about.role'),
    bioEn: `${en('about.bio1')}\n\n${en('about.bio2')}`,
    bioFa: `${fa('about.bio1')}\n\n${fa('about.bio2')}`,
    portraitAltEn: en('about.photoAlt'),
    portraitAltFa: fa('about.photoAlt'),
  };
}

const row = (overrides: Record<string, unknown> = {}): AboutRow =>
  aboutRowSchema.parse({ id: 1, createdAt: new Date(0), updatedAt: new Date(0), ...overrides });

describe('toAboutFormValues', () => {
  it('opens with the catalog values in each language when there is no row', () => {
    const fallbacks = catalogFallbacks();
    const values = toAboutFormValues(null, fallbacks);
    for (const { en, fa } of ABOUT_LOCALE_FIELDS) {
      expect(values[en]).toBe(fallbacks[en]);
      expect(values[fa]).toBe(fallbacks[fa]);
    }
    expect(values.leadFa).toBe(getIntl('fa').t('about.lead'));
    expect(values.portraitImage).toBe('');
    expect(values.cofoundersEn).toEqual([]);
    expect(values.cofoundersFa).toEqual([]);
  });

  it('opens the same with an empty row as with none', () => {
    const fallbacks = catalogFallbacks();
    expect(toAboutFormValues(row({ leadEn: '   ' }), fallbacks)).toEqual(
      toAboutFormValues(null, fallbacks),
    );
  });

  it('lets a stored value win, field by field', () => {
    const values = toAboutFormValues(
      row({ leadEn: 'Stored lead', nameFa: 'نام ذخیره‌شده' }),
      catalogFallbacks(),
    );
    expect(values.leadEn).toBe('Stored lead');
    expect(values.nameFa).toBe('نام ذخیره‌شده');
    expect(values.leadFa).toBe(getIntl('fa').t('about.lead'));
  });

  it('never fills a Persian field from the English value', () => {
    const values = toAboutFormValues(
      row({ leadEn: 'Stored lead', leadFa: '' }),
      catalogFallbacks(),
    );
    expect(values.leadFa).not.toBe('Stored lead');
    for (const { en, fa } of ABOUT_LOCALE_FIELDS) {
      expect(values[fa]).not.toBe(values[en]);
    }
  });

  it('carries the co-founders and their photograph paths through', () => {
    const values = toAboutFormValues(
      row({
        cofoundersEn: JSON.stringify([
          { name: 'Nima', role: '', bio: '', image: PATH, imageAlt: 'Nima' },
        ]),
      }),
      catalogFallbacks(),
    );
    expect(values.cofoundersEn).toEqual([
      { name: 'Nima', role: '', bio: '', image: PATH, imageAlt: 'Nima' },
    ]);
  });

  it('is a valid form, so an untouched editor can save', () => {
    expect(aboutFormSchema.safeParse(toAboutFormValues(null, catalogFallbacks())).success).toBe(
      true,
    );
  });
});

describe('the form rules', () => {
  const base = toAboutFormValues(null, catalogFallbacks());

  it('requires a portrait description in both languages once a portrait is uploaded', () => {
    const result = aboutSubmissionSchema.safeParse({
      ...base,
      portraitImage: PATH,
      portraitAltFa: '',
    });
    expect(result.success).toBe(false);
    expect(result.error?.issues.map(issue => issue.path.join('.'))).toEqual(['portraitAltFa']);
  });

  it('checks both co-founder lists against the ENGLISH photograph', () => {
    const result = aboutSubmissionSchema.safeParse({
      ...base,
      cofoundersEn: [{ name: 'Nima', role: '', bio: '', image: PATH, imageAlt: 'Nima' }],
      cofoundersFa: [{ name: 'نیما', role: '', bio: '', image: '', imageAlt: '' }],
    });
    expect(result.success).toBe(false);
    expect(result.error?.issues.map(issue => issue.path.join('.'))).toEqual([
      'cofoundersFa.0.imageAlt',
    ]);
  });

  it('refuses an English co-founder list beside an empty Persian one', () => {
    const result = aboutSubmissionSchema.safeParse({
      ...base,
      cofoundersEn: [{ name: 'Nima', role: '', bio: '', image: '', imageAlt: '' }],
    });
    expect(result.error?.issues.map(issue => issue.path.join('.'))).toEqual(['cofoundersFa']);
  });

  it('refuses a key the form does not send', () => {
    expect(aboutSubmissionSchema.safeParse({ ...base, born: '1980' }).success).toBe(false);
  });
});

describe('toAboutColumns', () => {
  it('copies the photograph path from English to Persian by index, and nothing else', () => {
    const parsed = aboutSubmissionSchema.parse({
      ...toAboutFormValues(null, catalogFallbacks()),
      cofoundersEn: [{ name: 'Nima', role: 'A', bio: 'B', image: PATH, imageAlt: 'Nima' }],
      cofoundersFa: [{ name: 'نیما', role: 'ا', bio: 'ب', image: '', imageAlt: 'نیما' }],
    });
    const columns = toAboutColumns(parsed);
    expect(columns.cofoundersFa).toEqual([
      { name: 'نیما', role: 'ا', bio: 'ب', image: PATH, imageAlt: 'نیما' },
    ]);
    expect(columns.portraitImage).toBeNull();
    expect(columns.leadFa).toBe(getIntl('fa').t('about.lead'));
  });
});
