// src/common/schemas/about.ts
/**
 * Contracts for the `about` singleton (prompt 35) — the editable CONTENT of `/about`.
 *
 * One row, id 1, and possibly none: nothing is seeded, and `/about` renders the message
 * catalog's `about.*` text and the shipped portrait while no row exists. A row that does
 * exist falls back FIELD BY FIELD — an empty column shows the catalog's wording for that
 * field — and that resolution happens in `AboutScreen`, which holds the catalog. This file
 * only reads, localizes and validates.
 *
 * ─── READ TOLERANT, WRITE EXACT ───────────────────────────────────────────────────
 * Every text column reads NULL or an ABSENT key as `''` (the ban at the foot of AGENTS.md),
 * the portrait through `imagePath`, and each co-founder list through `jsonArrayOfValid`, so
 * NULL, junk JSON and a malformed item read as "no item" while good siblings stay. Pinned
 * per column in `__tests__/about.test.ts`. The write schema is a `strictObject`.
 */
import { z } from 'zod';
import { jsonArrayOfValid, looseString } from './helpers';
import { pickLocale, type Locale } from './locale';
import { imagePath, imagePathWrite, toLocaleImage, type LocaleImage } from './image';
import { founderSchema } from './studio';

/** The id every read and write pins to. Exported so the repository never spells it twice. */
export const ABOUT_ID = 1;

/** NULL or an absent key -> `''`. `looseString` alone accepts NULL but not an absent key. */
const text = z.preprocess(value => value ?? '', looseString);

/**
 * A co-founder: `studio`'s founder without `born` — a name, a role, a biography and a
 * photograph with its description. Reuses the founder's leaves rather than restating them,
 * so the absent-key tolerance on `image` / `imageAlt` (`embeddedImagePath`,
 * `embeddedImageAlt`) comes with it. `founderSchema` itself is not edited.
 */
export const cofounderSchema = founderSchema.omit({ born: true });

export type Cofounder = z.infer<typeof cofounderSchema>;

/* ── READ ─────────────────────────────────────────────────────────────────────── */

export const aboutRowSchema = z.object({
  id: z.number(),

  leadEn: text,
  leadFa: text,
  disciplinesEn: text,
  disciplinesFa: text,
  basedEn: text,
  basedFa: text,
  profileHeadingEn: text,
  profileHeadingFa: text,
  nameEn: text,
  nameFa: text,
  roleEn: text,
  roleFa: text,
  /** Several paragraphs, separated by a blank line. */
  bioEn: text,
  bioFa: text,

  /** An upload path, or `null` for the shipped portrait. */
  portraitImage: z.preprocess(value => value ?? null, imagePath),
  portraitAltEn: text,
  portraitAltFa: text,

  cofoundersEn: jsonArrayOfValid(cofounderSchema),
  cofoundersFa: jsonArrayOfValid(cofounderSchema),

  createdAt: z.date(),
  updatedAt: z.date(),
});

export type AboutRow = z.infer<typeof aboutRowSchema>;

/* ── LOCALE MAPPER ────────────────────────────────────────────────────────────── */

/**
 * A biography -> its paragraphs. Split on a blank line (any whitespace between two line
 * breaks counts), each paragraph trimmed, the empty ones dropped. A single line break inside
 * a paragraph is kept, as it was typed.
 */
export function toParagraphs(value: string): string[] {
  return value
    .split(/\r?\n\s*\r?\n/)
    .map(paragraph => paragraph.trim())
    .filter(paragraph => paragraph !== '');
}

export interface LocaleCofounder {
  name: string;
  role: string;
  bio: string[];
  /** `null` when there is no photograph, or no description of it in this language. */
  image: LocaleImage | null;
}

export interface About {
  lead: string;
  disciplines: string;
  based: string;
  profileHeading: string;
  name: string;
  role: string;
  /** `[]` when no biography is stored — the page then shows the catalog's. */
  bio: string[];
  /** `null` for the shipped portrait (none stored, or no description in this language). */
  portrait: LocaleImage | null;
  /** In order; a co-founder with no name in this language is left out. */
  cofounders: LocaleCofounder[];
}

function toLocaleCofounder(cofounder: Cofounder): LocaleCofounder {
  const alt = cofounder.imageAlt.trim();
  return {
    name: cofounder.name.trim(),
    role: cofounder.role.trim(),
    bio: toParagraphs(cofounder.bio),
    image:
      cofounder.image && alt ? { path: cofounder.image, alt, width: null, height: null } : null,
  };
}

export function toLocaleAbout(row: AboutRow, locale: Locale): About {
  return {
    lead: pickLocale(locale, row.leadEn, row.leadFa),
    disciplines: pickLocale(locale, row.disciplinesEn, row.disciplinesFa),
    based: pickLocale(locale, row.basedEn, row.basedFa),
    profileHeading: pickLocale(locale, row.profileHeadingEn, row.profileHeadingFa),
    name: pickLocale(locale, row.nameEn, row.nameFa),
    role: pickLocale(locale, row.roleEn, row.roleFa),
    bio: toParagraphs(pickLocale(locale, row.bioEn, row.bioFa)),
    portrait: toLocaleImage(locale, row.portraitImage, row.portraitAltEn, row.portraitAltFa),
    cofounders: pickLocale(locale, row.cofoundersEn, row.cofoundersFa)
      .map(toLocaleCofounder)
      .filter(cofounder => cofounder.name !== ''),
  };
}

/* ── WRITE ────────────────────────────────────────────────────────────────────── */

/** A co-founder as written: exact, and a photograph is never stored undescribed. */
export const cofounderWriteSchema = z
  .strictObject({
    name: z.string().min(1),
    role: z.string(),
    bio: z.string(),
    image: imagePathWrite,
    imageAlt: z.string(),
  })
  .refine(cofounder => cofounder.image === null || cofounder.imageAlt.trim() !== '', {
    path: ['imageAlt'],
    message: 'a photograph needs a description',
  });

export type CofounderWrite = z.infer<typeof cofounderWriteSchema>;

/**
 * The whole record, for the upsert. Every key is required — there is one save, of the
 * whole page, as for `contact` — and a portrait is never stored without a description in
 * both languages.
 */
export const aboutWriteSchema = z
  .strictObject({
    leadEn: z.string(),
    leadFa: z.string(),
    disciplinesEn: z.string(),
    disciplinesFa: z.string(),
    basedEn: z.string(),
    basedFa: z.string(),
    profileHeadingEn: z.string(),
    profileHeadingFa: z.string(),
    nameEn: z.string(),
    nameFa: z.string(),
    roleEn: z.string(),
    roleFa: z.string(),
    bioEn: z.string(),
    bioFa: z.string(),
    portraitImage: imagePathWrite,
    portraitAltEn: z.string().nullable(),
    portraitAltFa: z.string().nullable(),
    cofoundersEn: z.array(cofounderWriteSchema),
    cofoundersFa: z.array(cofounderWriteSchema),
  })
  .superRefine((values, ctx) => {
    if (values.portraitImage === null) return;
    for (const key of ['portraitAltEn', 'portraitAltFa'] as const) {
      if (!values[key]?.trim()) {
        ctx.addIssue({ code: 'custom', path: [key], message: 'a portrait needs a description' });
      }
    }
  });

export type AboutWrite = z.infer<typeof aboutWriteSchema>;
