// src/common/schemas/video.ts
/**
 * The contracts for an uploaded video (prompt 26) — the media entries' `videos` column and
 * the upload endpoint's success shape. Composed like `./image`.
 */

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
