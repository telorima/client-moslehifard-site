/**
 * THE COVER SWITCH (prompt 31) — `show_cover` on `design_works` and `media`, a column added
 * to tables whose rows predate it (migration 0012, NOT NULL DEFAULT 1).
 *
 * AGENTS.md's Bans: the tolerance is pinned FOR EACH COLUMN BY NAME, through the row schemas'
 * own leaves (`designWorkRowSchema.shape.showCover`, `mediaRowSchema.shape.showCover`), and
 * through whole rows that lack the key. A missing or NULL value reads as `true` — the page
 * keeps its cover — and only an explicit `false` hides it. The write is a required boolean.
 */
import { describe, expect, it } from 'vitest';
import { designWorkCreateSchema, designWorkRowSchema, toLocaleDesignWork } from '../design-work';
import { mediaCreateSchema, mediaRowSchema, toLocaleMedia } from '../media';

const TABLES = [
  ['design_works.show_cover', designWorkRowSchema.shape.showCover],
  ['media.show_cover', mediaRowSchema.shape.showCover],
] as const;

describe.each(TABLES)('%s — read tolerant', (_name, leaf) => {
  it('reads NULL and a missing value as shown', () => {
    expect(leaf.parse(null)).toBe(true);
    expect(leaf.parse(undefined)).toBe(true);
  });

  it('reads true and the stored 1 as shown, false and the stored 0 as hidden', () => {
    expect(leaf.parse(true)).toBe(true);
    expect(leaf.parse(1)).toBe(true);
    expect(leaf.parse(false)).toBe(false);
    expect(leaf.parse(0)).toBe(false);
  });

  it('reads junk as shown rather than throwing', () => {
    for (const junk of ['no', {}, 2]) expect(leaf.parse(junk)).toBe(true);
  });
});

describe('whole rows that predate migration 0012', () => {
  const now = new Date();

  it('parses a design work row without show_cover, and maps it to a page with its cover', () => {
    const parsed = designWorkRowSchema.parse({
      id: 1,
      slug: 'brass-handle',
      sortOrder: 0,
      titleEn: 'Brass Handle',
      titleFa: 'دستگیرهٔ برنجی',
      blurbEn: '',
      blurbFa: '',
      descriptionEn: '',
      descriptionFa: '',
      coverImage: null,
      coverAltEn: null,
      coverAltFa: null,
      galleryEn: null,
      galleryFa: null,
      credits: null,
      filters: null,
      pdfFile: null,
      layout: 'vertical',
      sectionOrder: null,
      createdAt: now,
      updatedAt: now,
    });
    expect(toLocaleDesignWork(parsed, 'fa').showCover).toBe(true);
  });

  it('parses a media row with show_cover NULL, and maps it to a page with its cover', () => {
    const parsed = mediaRowSchema.parse({
      id: 1,
      slug: 'domus-2024',
      projectSlug: null,
      sortOrder: 0,
      titleEn: 'A House on a Slope',
      titleFa: 'خانه‌ای بر شیب',
      blurbEn: '',
      blurbFa: '',
      excerptEn: '',
      excerptFa: '',
      contextEn: '',
      contextFa: '',
      coverImage: null,
      coverAltEn: null,
      coverAltFa: null,
      galleryEn: null,
      galleryFa: null,
      credits: null,
      filters: null,
      videos: null,
      layout: 'split',
      sectionOrder: null,
      showCover: null,
      createdAt: now,
      updatedAt: now,
    });
    expect(toLocaleMedia(parsed, 'en').showCover).toBe(true);
  });
});

describe('the write — a required boolean', () => {
  it.each([
    ['design_works', designWorkCreateSchema.shape.showCover],
    ['media', mediaCreateSchema.shape.showCover],
  ])('%s accepts true and false only', (_name, write) => {
    expect(write.parse(true)).toBe(true);
    expect(write.parse(false)).toBe(false);
    for (const bad of [null, undefined, 1, 'true'])
      expect(write.safeParse(bad).success).toBe(false);
  });
});
