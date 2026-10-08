/**
 * THE DETAIL LAYOUT (prompt 28) — `layout` and `section_order` on `design_works` and `media`,
 * two columns added to tables whose rows predate them.
 *
 * AGENTS.md's Bans: the tolerance is pinned FOR EACH COLUMN BY NAME, through the row schemas'
 * own leaves (`designWorkRowSchema.shape.sectionOrder`, …), not only through the helper in the
 * abstract. The read normalises (missing keys appended, unknown and repeated keys dropped, NULL
 * and junk read as the default order); the write is exact.
 */
import { describe, expect, it } from 'vitest';
import {
  DESIGN_SECTION_KEYS,
  MEDIA_SECTION_KEYS,
  normaliseSectionOrder,
  toSectionOrderColumn,
} from '../detail-layout';
import { designWorkCreateSchema, designWorkRowSchema, toLocaleDesignWork } from '../design-work';
import { mediaCreateSchema, mediaRowSchema, toLocaleMedia } from '../media';

describe('normaliseSectionOrder', () => {
  it('reads NULL and anything that is not an array as the default order', () => {
    for (const stored of [null, undefined, 42, 'pdf', { pdf: 1 }]) {
      expect(normaliseSectionOrder(DESIGN_SECTION_KEYS, stored)).toEqual([...DESIGN_SECTION_KEYS]);
    }
  });

  it('appends a MISSING key at the end, in the default order — a section added later still shows', () => {
    expect(normaliseSectionOrder(DESIGN_SECTION_KEYS, ['facts', 'pdf'])).toEqual([
      'facts',
      'pdf',
      'description',
      'photos',
      'gallery',
    ]);
  });

  it('drops an UNKNOWN key and a REPEATED one', () => {
    expect(
      normaliseSectionOrder(DESIGN_SECTION_KEYS, [
        'gallery',
        'videos',
        'gallery',
        7,
        'description',
        'pdf',
        'photos',
        'facts',
      ]),
    ).toEqual(['gallery', 'description', 'pdf', 'photos', 'facts']);
  });
});

describe('design_works.section_order and .layout — columns added to rows that predate them', () => {
  const order = designWorkRowSchema.shape.sectionOrder;
  const layout = designWorkRowSchema.shape.layout;

  it('reads NULL — every existing row — as the default order', () => {
    expect(order.parse(null)).toEqual([...DESIGN_SECTION_KEYS]);
  });

  it('reads unparseable JSON as the default order rather than throwing', () => {
    expect(order.parse('[pdf, facts')).toEqual([...DESIGN_SECTION_KEYS]);
  });

  it('reads a stored order back, normalised', () => {
    expect(order.parse(JSON.stringify(['pdf', 'facts', 'future-section']))).toEqual([
      'pdf',
      'facts',
      'description',
      'photos',
      'gallery',
    ]);
  });

  it("reads the layout, and anything but 'split' or 'vertical' as vertical", () => {
    expect(layout.parse('split')).toBe('split');
    expect(layout.parse('vertical')).toBe('vertical');
    for (const junk of [null, undefined, 'grid', 1]) expect(layout.parse(junk)).toBe('vertical');
  });

  it('parses a whole row that predates migration 0011, and maps it to the default page', () => {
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
      createdAt: new Date(),
      updatedAt: new Date(),
    });
    const work = toLocaleDesignWork(parsed, 'fa');
    expect(work.layout).toBe('vertical');
    expect(work.sectionOrder).toEqual([...DESIGN_SECTION_KEYS]);
  });

  it('writes a permutation or NULL, and nothing else', () => {
    const write = designWorkCreateSchema.shape.sectionOrder;
    expect(write.parse(null)).toBeNull();
    expect(write.parse(['gallery', 'facts', 'photos', 'pdf', 'description'])).toHaveLength(5);
    for (const bad of [
      ['gallery', 'facts', 'photos', 'pdf'],
      ['gallery', 'gallery', 'facts', 'photos', 'pdf'],
      ['gallery', 'facts', 'photos', 'pdf', 'note'],
    ]) {
      expect(write.safeParse(bad).success).toBe(false);
    }
    expect(designWorkCreateSchema.shape.layout.safeParse('grid').success).toBe(false);
  });
});

describe('media.section_order and .layout — the media keys', () => {
  it('reads NULL as the default media order and a partial one normalised', () => {
    const order = mediaRowSchema.shape.sectionOrder;
    expect(order.parse(null)).toEqual([...MEDIA_SECTION_KEYS]);
    expect(order.parse(JSON.stringify(['related', 'pdf', 'videos']))).toEqual([
      'related',
      'videos',
      'note',
      'photos',
      'facts',
      'gallery',
    ]);
  });

  it('parses a whole media row with NULL order and maps layout and order through', () => {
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
      createdAt: new Date(),
      updatedAt: new Date(),
    });
    const entry = toLocaleMedia(parsed, 'en');
    expect(entry.layout).toBe('split');
    expect(entry.sectionOrder).toEqual([...MEDIA_SECTION_KEYS]);
  });

  it('refuses a design key in a media write', () => {
    const write = mediaCreateSchema.shape.sectionOrder;
    expect(write.safeParse(['note', 'videos', 'photos', 'facts', 'related', 'pdf']).success).toBe(
      false,
    );
  });
});

describe('toSectionOrderColumn', () => {
  it('writes the default order as NULL and any other as the array', () => {
    expect(toSectionOrderColumn(MEDIA_SECTION_KEYS, [...MEDIA_SECTION_KEYS])).toBeNull();
    const custom = ['videos', 'note', 'photos', 'facts', 'related', 'gallery'] as const;
    expect(toSectionOrderColumn(MEDIA_SECTION_KEYS, custom)).toEqual([...custom]);
  });
});
