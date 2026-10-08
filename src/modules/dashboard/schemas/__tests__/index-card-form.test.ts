// @vitest-environment node
/**
 * `toIndexCardFormValues` (prompt 34): an index card opens showing what the front page shows
 * now. A stored value that holds anything after a trim wins; otherwise the fallback for THAT
 * language fills the field, and the Persian one is never the English value.
 */
import { describe, expect, it } from 'vitest';
import type { IndexCardRow } from '@/common/schemas/index-card';
import { toIndexCardFormValues, type IndexCardFallbacks } from '../index-card-form';

const FALLBACKS: IndexCardFallbacks = {
  titleEn: 'Projects',
  titleFa: 'پروژه‌ها',
  captionEn: 'The archive',
  captionFa: 'آرشیو',
};

const row = (overrides: Partial<IndexCardRow> = {}): IndexCardRow => ({
  sectionId: 'projects',
  titleEn: '',
  titleFa: '',
  captionEn: '',
  captionFa: '',
  coverImage: null,
  coverAltEn: '',
  coverAltFa: '',
  createdAt: new Date(0),
  updatedAt: new Date(0),
  ...overrides,
});

describe('toIndexCardFormValues', () => {
  it('fills an empty row with the fallbacks, and leaves the picture empty', () => {
    expect(toIndexCardFormValues(row(), FALLBACKS)).toEqual({
      titleEn: 'Projects',
      titleFa: 'پروژه‌ها',
      captionEn: 'The archive',
      captionFa: 'آرشیو',
      coverImage: '',
      coverAltEn: '',
      coverAltFa: '',
    });
  });

  it('treats a missing row exactly like an empty one', () => {
    expect(toIndexCardFormValues(null, FALLBACKS)).toEqual(toIndexCardFormValues(row(), FALLBACKS));
  });

  it('lets a stored title win over its fallback, per language', () => {
    const values = toIndexCardFormValues(row({ titleEn: 'Our work' }), FALLBACKS);
    expect(values.titleEn).toBe('Our work');
    expect(values.titleFa).toBe('پروژه‌ها');
  });

  it('counts a whitespace-only stored value as empty', () => {
    expect(toIndexCardFormValues(row({ titleEn: '   ' }), FALLBACKS).titleEn).toBe('Projects');
  });

  it('never fills the Persian side from the English value', () => {
    const values = toIndexCardFormValues(row({ titleEn: 'Our work' }), FALLBACKS);
    expect(values.titleFa).toBe(FALLBACKS.titleFa);
    expect(values.titleFa).not.toBe('Our work');
  });

  it('carries a stored caption, picture and descriptions through untouched', () => {
    const path = '2026/08/0123456789abcdef0123456789abcdef.jpg';
    const values = toIndexCardFormValues(
      row({ captionEn: 'Kept', coverImage: path, coverAltEn: 'A', coverAltFa: 'ب' }),
      FALLBACKS,
    );
    expect(values).toMatchObject({
      captionEn: 'Kept',
      captionFa: 'آرشیو',
      coverImage: path,
      coverAltEn: 'A',
      coverAltFa: 'ب',
    });
  });
});
