// src/common/schemas/team-member.ts
/**
 * The contract for `team_members` (prompt 23): the people in the "Team" accordion under the
 * portrait on `/about`.
 *
 * Shaped like `./fact-label` — a row, a create/update pair, one locale mapper — plus the
 * photograph `./image` already knows how to read: one stored path and a per-locale
 * description, collapsed by `toLocaleImage` into `{ path, alt } | null`.
 *
 * READ tolerant, WRITE exact. The dashboard's submission schemas
 * (`modules/dashboard/schemas/team-member-form.ts`) are what an action parses; these describe
 * what a column may hold.
 */
import { z } from 'zod';
import { looseString } from './helpers';
import { imagePath, toLocaleImage, type LocaleImage } from './image';
import { pickLocale, type Locale } from './locale';

/* ── READ ─────────────────────────────────────────────────────────────────────── */

export const teamMemberRowSchema = z.object({
  id: z.number(),
  nameEn: z.string(),
  nameFa: z.string(),
  /** `looseString`: NOT NULL with a default, but a row edited by hand may still hold NULL. */
  roleEn: looseString,
  roleFa: looseString,
  /**
   * `''` is the stored spelling of "no photograph" (the column's default); `imagePath`
   * degrades it — and any path `/api/media` would refuse — to `null`.
   */
  image: imagePath,
  imageAltEn: looseString,
  imageAltFa: looseString,
  sortOrder: z.number(),
  visible: z.boolean(),
  createdAt: z.date(),
  updatedAt: z.date(),
});

export type TeamMemberRow = z.infer<typeof teamMemberRowSchema>;

/* ── LOCALE MAPPER ────────────────────────────────────────────────────────────── */

/** What `/about` renders for one member, in one language. */
export interface TeamMember {
  id: number;
  name: string;
  /** `''` when the member has no role; the page then prints the name alone. */
  role: string;
  /** `null` with no photograph, OR with one nobody described in this locale — see `./image`. */
  image: LocaleImage | null;
}

export function toLocaleTeamMember(row: TeamMemberRow, locale: Locale): TeamMember {
  return {
    id: row.id,
    name: pickLocale(locale, row.nameEn, row.nameFa),
    role: pickLocale(locale, row.roleEn, row.roleFa).trim(),
    image: toLocaleImage(locale, row.image, row.imageAltEn, row.imageAltFa),
  };
}

/* ── WRITE ────────────────────────────────────────────────────────────────────── */

export const teamMemberCreateSchema = z.object({
  nameEn: z.string().min(1),
  nameFa: z.string().min(1),
  roleEn: z.string(),
  roleFa: z.string(),
  /** A stored upload path, or `''` for none — the column is NOT NULL. */
  image: z.string(),
  imageAltEn: z.string(),
  imageAltFa: z.string(),
  sortOrder: z.number().int(),
  visible: z.boolean(),
});

export type TeamMemberCreate = z.infer<typeof teamMemberCreateSchema>;

/** Every field optional: the reorder writes only `sortOrder`, the toggle only `visible`. */
export const teamMemberUpdateSchema = teamMemberCreateSchema.partial();

export type TeamMemberUpdate = z.infer<typeof teamMemberUpdateSchema>;
