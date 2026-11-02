/**
 * The `home_backdrop` singleton (prompt 46). The ban at the foot of AGENTS.md, pinned per
 * column: NULL, an ABSENT key and a junk path all read as `null` — the shipped photograph —
 * because a hand-edited row must never blank the front page. And the write is exact.
 */
import { describe, expect, it } from 'vitest';
import {
  homeBackdropRowSchema,
  homeBackdropWriteSchema,
  toHomeBackdropImages,
} from '../home-backdrop';

const PATH = '2026/11/0123456789abcdef0123456789abcdef.jpg';
const stamps = { id: 1, createdAt: new Date(0), updatedAt: new Date(0) };

describe('homeBackdropRowSchema — read tolerant, per column', () => {
  it.each(['nightImage', 'dayImage'] as const)(
    'reads %s as null when NULL, absent or junk',
    key => {
      const other = key === 'nightImage' ? 'dayImage' : 'nightImage';
      for (const value of [null, undefined, '../../etc/passwd', '/home/landing.webp', 42]) {
        const row = homeBackdropRowSchema.parse({ ...stamps, [other]: PATH, [key]: value });
        expect(row[key]).toBeNull();
        // Independent: the other column keeps its upload.
        expect(row[other]).toBe(PATH);
      }
    },
  );

  it('keeps a stored upload path', () => {
    const row = homeBackdropRowSchema.parse({ ...stamps, nightImage: PATH, dayImage: PATH });
    expect(row).toMatchObject({ nightImage: PATH, dayImage: PATH });
  });
});

describe('toHomeBackdropImages', () => {
  it('answers both null with no row', () => {
    expect(toHomeBackdropImages(null)).toEqual({ nightImage: null, dayImage: null });
  });

  it('passes each stored path through on its own', () => {
    const row = homeBackdropRowSchema.parse({ ...stamps, nightImage: null, dayImage: PATH });
    expect(toHomeBackdropImages(row)).toEqual({ nightImage: null, dayImage: PATH });
  });
});

describe('homeBackdropWriteSchema — exact', () => {
  it('accepts two paths, or nulls', () => {
    expect(homeBackdropWriteSchema.safeParse({ nightImage: PATH, dayImage: null }).success).toBe(
      true,
    );
  });

  it('refuses an unknown key', () => {
    const result = homeBackdropWriteSchema.safeParse({
      nightImage: null,
      dayImage: null,
      nightAltEn: 'a house',
    });
    expect(result.success).toBe(false);
  });

  it('refuses a path /api/uploads did not generate', () => {
    for (const bad of ['../../etc/passwd', '/home/landing.webp', '']) {
      expect(homeBackdropWriteSchema.safeParse({ nightImage: bad, dayImage: null }).success).toBe(
        false,
      );
    }
  });

  it('refuses a missing key', () => {
    expect(homeBackdropWriteSchema.safeParse({ nightImage: null }).success).toBe(false);
  });
});
