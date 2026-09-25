// src/common/schemas/video.ts
/**
 * The contracts for an uploaded video (prompt 26) — the media entries' `videos` column and
 * the upload endpoint's success shape. Composed like `./image`, and following the same rule:
 * the read side degrades, the write side does not.
 *
 * ─── ONE COLUMN, NOT A PAIR ───────────────────────────────────────────────────────
 * A gallery is two index-aligned columns because every photograph carries a sentence in
 * each language that a screen reader speaks. A video's FILE and POSTER are the same in both
 * languages and only its caption differs, so one JSON array holds `{ path, poster,
 * captionEn, captionFa }` and `toLocaleVideos` picks the caption per locale. There is no
 * alignment to keep, because there is only one list.
 *
 * ─── A CAPTION IS OPTIONAL, AND NEVER BORROWED ────────────────────────────────────
 * A video with no caption in a language shows none on that language's page. Nothing is
 * filled in from the other language — the rule prompt 14 made general.
 */
import { z } from 'zod';
import { mediaUrl, STORED_VIDEO_PATH_PATTERN } from '@/common/constants/uploads';
import { jsonArray, looseString } from './helpers';
import { embeddedImagePath, imagePathWrite } from './image';
import { pickLocale, type Locale } from './locale';

/* ─────────────────────────────────────────────────────────────────────────────
   READ
   ───────────────────────────────────────────────────────────────────────────── */

/**
 * A stored video path, or `null` — `imagePath`'s video twin. A value that does not match
 * the generated shape degrades to `null`, and the item is then dropped by the locale mapper
 * rather than rendered as a player with no source.
 */
export const videoPath = z.string().regex(STORED_VIDEO_PATH_PATTERN).nullable().catch(null);

/**
 * One video, as stored inside the `videos` JSON array.
 *
 * EVERY LEAF TOLERATES ITS OWN ABSENCE, the way `embeddedImagePath` does — the ban at the
 * foot of AGENTS.md. `jsonArray` degrades an item that fails its schema to an EMPTY LIST,
 * which is how a section of a page disappears with the gate green; a key added to this
 * object later must read `undefined` as its empty value, and these already do.
 */
export const videoItemSchema = z.object({
  path: z.preprocess(value => value ?? null, videoPath),
  poster: embeddedImagePath,
  captionEn: z.preprocess(value => value ?? '', looseString),
  captionFa: z.preprocess(value => value ?? '', looseString),
});

export type VideoItem = z.infer<typeof videoItemSchema>;

/**
 * The column: a JSON string in, a real array out, `[]` for NULL — the state of every row
 * that predates migration 0009 — and for anything unreadable.
 */
export const videosColumn = jsonArray(videoItemSchema);

/* ─────────────────────────────────────────────────────────────────────────────
   LOCALE MAPPING
   ───────────────────────────────────────────────────────────────────────────── */

/** What the public page receives: URLs to hand a `<video>`, and this locale's caption. */
export interface LocaleVideo {
  src: string;
  /** The poster's URL, or `null` for none — the browser shows the first frame it loads. */
  poster: string | null;
  /** `''` when this language has none. */
  caption: string;
}

/** The stored list -> the playable videos, in stored order. An item with no path is dropped. */
export function toLocaleVideos(locale: Locale, items: readonly VideoItem[]): LocaleVideo[] {
  return items.flatMap(item =>
    item.path
      ? [
          {
            src: mediaUrl(item.path),
            poster: item.poster ? mediaUrl(item.poster) : null,
            caption: pickLocale(locale, item.captionEn, item.captionFa).trim(),
          },
        ]
      : [],
  );
}

/* ─────────────────────────────────────────────────────────────────────────────
   THE UPLOAD ENDPOINT'S SUCCESS SHAPE
   ───────────────────────────────────────────────────────────────────────────── */

/**
 * What `POST /api/uploads/video` returns on success. Here rather than beside the route for
 * the reason `UploadedImage` gives: the dashboard's uploader reads it, and `modules → app`
 * is not a legal import direction.
 *
 * No dimensions and no duration: reading either means parsing the container past its first
 * box (an MP4's `moov` can sit at the very end), and no render needs them — the `<video>`
 * element reads its own size from the file's metadata, `preload="metadata"`.
 */
export interface UploadedVideo {
  /** The stored path, relative to `UPLOAD_DIR`. This is what goes in the column. */
  path: string;
  bytes: number;
}

/* ─────────────────────────────────────────────────────────────────────────────
   WRITE — exact
   ───────────────────────────────────────────────────────────────────────────── */

/**
 * One video on the way in. The path must be one `/api/uploads/video` generated and the
 * poster one `/api/uploads` generated — an IMAGE path, never a video's, which is why the two
 * patterns were kept apart in `constants/uploads`.
 */
export const videoItemWriteSchema = z.strictObject({
  path: z.string().regex(STORED_VIDEO_PATH_PATTERN),
  poster: imagePathWrite,
  captionEn: z.string(),
  captionFa: z.string(),
});

export type VideoItemWrite = z.infer<typeof videoItemWriteSchema>;
