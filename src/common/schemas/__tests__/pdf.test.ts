/**
 * `design_works.pdf_file` (prompt 27) — a column added to a table whose rows predate it.
 *
 * AGENTS.md's Bans: a column added with no default is NULL on every existing row, and a read
 * schema that rejects NULL takes the page down on its first read. So the tolerance is pinned
 * FOR THIS COLUMN BY NAME, through `designWorkRowSchema.shape.pdfFile` — the leaf the
 * repository actually parses with — and through a whole row, not through `pdfPath` in the
 * abstract.
 */
import { describe, expect, it } from 'vitest';
import { designWorkCreateSchema, designWorkRowSchema, toLocaleDesignWork } from '../design-work';
import { pdfPathWrite, toLocalePdf } from '../pdf';

const PDF = '2026/09/0123456789abcdef0123456789abcdef.pdf';
const IMAGE = '2026/09/0123456789abcdef0123456789abcdef.jpg';

describe('design_works.pdf_file — a column added to rows that predate it', () => {
  const column = designWorkRowSchema.shape.pdfFile;

  it('reads NULL — the state of every existing row — as no PDF, not a failed row', () => {
    expect(column.parse(null)).toBeNull();
  });

  it('reads junk as no PDF rather than throwing', () => {
    for (const junk of ['', 'notes.pdf', '../../etc/passwd', IMAGE, 42, undefined]) {
      expect(column.parse(junk)).toBeNull();
    }
  });

  it('reads a stored PDF path back as itself', () => {
    expect(column.parse(PDF)).toBe(PDF);
  });

  it('parses a whole design-work row whose pdf_file is NULL, and maps it to no PDF', () => {
    const row = {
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
      createdAt: new Date(),
      updatedAt: new Date(),
    };
    const parsed = designWorkRowSchema.parse(row);
    expect(parsed.pdfFile).toBeNull();
    expect(toLocaleDesignWork(parsed, 'en').pdf).toBeNull();
    expect(toLocaleDesignWork({ ...parsed, pdfFile: PDF }, 'fa').pdf).toEqual({
      src: `/api/media/${PDF}`,
    });
  });
});

describe('toLocalePdf', () => {
  it('turns a stored path into the media URL, and null into null', () => {
    expect(toLocalePdf(PDF)).toEqual({ src: `/api/media/${PDF}` });
    expect(toLocalePdf(null)).toBeNull();
  });
});

describe('the write side is exact', () => {
  it('accepts a stored PDF path or null, and nothing else', () => {
    expect(pdfPathWrite.parse(PDF)).toBe(PDF);
    expect(pdfPathWrite.parse(null)).toBeNull();
    for (const bad of ['', IMAGE, '../../etc/passwd', `${PDF}.part`]) {
      expect(pdfPathWrite.safeParse(bad).success).toBe(false);
    }
  });

  it('requires the key on a design-work write — strictObject, no silent default', () => {
    expect(designWorkCreateSchema.shape.pdfFile.safeParse(undefined).success).toBe(false);
  });
});
