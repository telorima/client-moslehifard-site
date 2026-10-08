// src/common/schemas/detail-layout.ts
/**
 * THE DETAIL LAYOUT (prompt 28) — how a design work's or a media entry's public page is laid
 * out, chosen per record in the dashboard. Two columns on each table, `layout` and
 * `section_order` (migration 0011), and the one typed list of section keys per entity that the
 * row schema, the dashboard form and the page all read.
 *
 *  - `'vertical'`: one column, the sections in the record's `sectionOrder`.
 *  - `'split'`:    the header full width, then two equal columns — the photographs, the facts
 *                  and the text at the inline start, the PDF or the videos at the inline end.
 *
 * The HEADER (back link, title, blurb — and on media the eyebrow and the quote) is not a
 * section: it is not orderable and always comes first, so it has no key here.
 *
 * Since prompt 31 a third column sits beside them, `show_cover` (migration 0012): whether the
 * page shows the record's cover in its head plates and viewer. The card keeps it either way.
 *
 * ─── THE STORED ORDER IS NORMALISED ON READ, NEVER TRUSTED ────────────────────────
 * `section_order` is a JSON array of keys, or NULL for "the default order". A row written
 * before a section existed lacks its key; a row written by a later version may name one this
 * build does not know. Neither may take a section off the page, so the read APPENDS every
 * missing key in its default position order, DROPS unknown keys and repeats, and reads NULL
 * or junk as the default order (AGENTS.md's Bans: a column added to rows that predate it).
 * The write is exact: a permutation of this entity's keys, or NULL.
 */
import { z } from 'zod';

/* ── THE LAYOUTS ──────────────────────────────────────────────────────────────── */

export const DETAIL_LAYOUTS = ['vertical', 'split'] as const;

export type DetailLayout = (typeof DETAIL_LAYOUTS)[number];

export const DEFAULT_DETAIL_LAYOUT: DetailLayout = 'vertical';

/* ── THE SECTION KEYS, IN THEIR DEFAULT ORDER ─────────────────────────────────── */

/**
 * A design work's orderable sections, in the order the page had before prompt 28: the
 * description (`.prose`), the PDF, the head photographs (`DetailPlates`: the cover first),
 * the facts table, and the rest of the photographs (`GalleryBand`).
 */
export const DESIGN_SECTION_KEYS = ['description', 'pdf', 'photos', 'facts', 'gallery'] as const;

export type DesignSectionKey = (typeof DESIGN_SECTION_KEYS)[number];

/**
 * A media entry's orderable sections, in the order the page had before prompt 28: the note,
 * the videos, the head photographs, the facts table, the related project and the rest of the
 * photographs.
 */
export const MEDIA_SECTION_KEYS = [
  'note',
  'videos',
  'photos',
  'facts',
  'related',
  'gallery',
] as const;

export type MediaSectionKey = (typeof MEDIA_SECTION_KEYS)[number];

/* ── NORMALISING ──────────────────────────────────────────────────────────────── */

/**
 * Any stored value -> a full order of `keys`: the known keys it names, first occurrence
 * only, then every key it left out, in the default order. Anything that is not an array
 * (NULL, a number, an object) is the default order.
 */
export function normaliseSectionOrder<K extends string>(keys: readonly K[], stored: unknown): K[] {
  const known = new Set<string>(keys);
  const named = Array.isArray(stored)
    ? stored.filter((key): key is K => typeof key === 'string' && known.has(key))
    : [];
  const unique = [...new Set(named)];
  return [...unique, ...keys.filter(key => !unique.includes(key))];
}

/** Whether `order` is `keys` in their default order — written as NULL, see `toSectionOrderColumn`. */
export function isDefaultSectionOrder<K extends string>(
  keys: readonly K[],
  order: readonly K[],
): boolean {
  return order.length === keys.length && order.every((key, index) => key === keys[index]);
}

/**
 * A permutation of `keys` -> what the column stores: NULL for the default order, so a record
 * nobody reordered keeps following the default if a later prompt changes it.
 */
export function toSectionOrderColumn<K extends string>(
  keys: readonly K[],
  order: readonly K[],
): K[] | null {
  return isDefaultSectionOrder(keys, order) ? null : [...order];
}

/* ── READ ─────────────────────────────────────────────────────────────────────── */

/** `layout` — NOT NULL DEFAULT 'vertical'; anything else a hand-edited row holds reads as vertical. */
export const layoutColumn = z.enum(DETAIL_LAYOUTS).catch(DEFAULT_DETAIL_LAYOUT);

/**
 * `section_order` — a JSON string, NULL, or junk -> always a full order of `keys`. Never
 * throws: a malformed order is a page in the default order, not a blank route.
 */
export const sectionOrderColumn = <const K extends string>(keys: readonly K[]) =>
  // `.optional()`: a row object without the key at all (a fixture, a partial select) is the
  // default order too, not a failed parse.
  z
    .unknown()
    .optional()
    .transform((value): K[] => {
      if (typeof value !== 'string') return normaliseSectionOrder(keys, value);
      try {
        return normaliseSectionOrder(keys, JSON.parse(value));
      } catch {
        return normaliseSectionOrder(keys, null);
      }
    });

/**
 * `show_cover` (prompt 31) — NOT NULL DEFAULT 1, so every row that predates migration 0012
 * reads as shown. The read is tolerant all the same (AGENTS.md's Bans): only an explicit
 * `false` (or the raw `0` SQLite stores for it) hides the cover; NULL, a missing key and
 * anything else read as `true`, because a page that silently lost its photograph is the
 * failure the ban exists for.
 */
export const showCoverColumn = z
  .unknown()
  .optional()
  .transform((value): boolean => value !== false && value !== 0);

/* ── WRITE ────────────────────────────────────────────────────────────────────── */

/** Every key once, and nothing else — the check the write and the dashboard schemas share. */
export function isSectionPermutation(keys: readonly string[], order: readonly string[]): boolean {
  return order.length === keys.length && new Set(order).size === keys.length;
}

/**
 * The exact write side: a permutation of `keys` — each key once, none missing (the enum
 * already refuses an unknown one) — or NULL for the default order.
 */
export const sectionOrderWrite = <const K extends string>(keys: readonly [K, ...K[]]) =>
  z
    .array(z.enum(keys))
    .refine(order => isSectionPermutation(keys, order), 'every section once')
    .nullable();

export const layoutWrite = z.enum(DETAIL_LAYOUTS);

/** `show_cover` (prompt 31): a required boolean — a submission without it is refused. */
export const showCoverWrite = z.boolean();
