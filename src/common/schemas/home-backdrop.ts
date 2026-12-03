// src/common/schemas/home-backdrop.ts
/**
 * Contracts for the `home_backdrop` singleton (prompt 46) — the front page's photograph,
 * one per theme, uploaded from `/dashboard/index-cards`.
 *
 * One row, id 1, and possibly none: nothing is seeded, and the front page shows the
 * shipped `public/home/landing-night.webp` / `landing.webp` while no row exists. Each
 * column falls back ON ITS OWN, so a stored day picture beside a NULL night picture shows
 * the upload in the light theme and the shipped file in the dark one.
 *
 * ─── READ TOLERANT, WRITE EXACT ───────────────────────────────────────────────────
 * Both paths read through `imagePath`: NULL, an ABSENT key and a path that is not one
 * `/api/uploads` generated all read as `null` — the shipped file — so a hand-edited row can
 * never blank the front page. The write schema is a `strictObject` of `imagePathWrite`.
 *
 * ─── NO ALT TEXT, ON PURPOSE ──────────────────────────────────────────────────────
 * Every other uploaded picture carries a description in both languages and
 * `requireAltWithImage` enforces it. This one does not, and must not: the backdrop is
 * decorative (`alt=""`, inside an `aria-hidden` wrapper) — the five links are the page's
 * content. A description here would be read aloud by nothing, and requiring one would only
 * make the owner write two sentences nobody hears.
 */
import { z } from 'zod';
import { imagePath, imagePathWrite } from './image';

/** The id every read and write pins to. Exported so the repository never spells it twice. */
export const HOME_BACKDROP_ID = 1;

/** NULL or an absent key -> `null`; a non-upload path -> `null` (`imagePath`'s catch). */
const storedPath = z.preprocess(value => value ?? null, imagePath);

/* ── READ ─────────────────────────────────────────────────────────────────────── */

export const homeBackdropRowSchema = z.object({
  id: z.number(),
  /** The dark theme's picture, or `null` for the shipped night photograph. */
  nightImage: storedPath,
  /** The light theme's picture, or `null` for the shipped day photograph. */
  dayImage: storedPath,
  createdAt: z.date(),
  updatedAt: z.date(),
});

export type HomeBackdropRow = z.infer<typeof homeBackdropRowSchema>;

/** What the front page needs: two stored paths, each `null` for its shipped file. */
export interface HomeBackdropImages {
  nightImage: string | null;
  dayImage: string | null;
}

/** No locale: the picture is the same in both languages. `null` row -> both shipped. */
export function toHomeBackdropImages(row: HomeBackdropRow | null): HomeBackdropImages {
  return { nightImage: row?.nightImage ?? null, dayImage: row?.dayImage ?? null };
}

/* ── WRITE ────────────────────────────────────────────────────────────────────── */

export const homeBackdropWriteSchema = z.strictObject({
  nightImage: imagePathWrite,
  dayImage: imagePathWrite,
});

export type HomeBackdropWrite = z.infer<typeof homeBackdropWriteSchema>;
