// src/common/schemas/pdf.ts
/**
 * The contracts for an uploaded PDF (prompt 27) — the `design_works.pdf_file` column and the
 * upload endpoint's success shape. Composed like `./image` and `./video`, and following the
 * same rule: the read side degrades, the write side does not.
 *
 * ─── ONE FILE, BOTH LANGUAGES ─────────────────────────────────────────────────────
 * A design work carries at most one PDF (A1), and it is the same file on `/en` and `/fa` —
 * a presentation is a set of pages, not a sentence to translate. So the column is a single
 * path, not an `_en`/`_fa` pair, and the locale mapper does not pick anything per language.
 */
import { z } from 'zod';
import { mediaUrl, STORED_PDF_PATH_PATTERN } from '@/common/constants/uploads';

/* ─────────────────────────────────────────────────────────────────────────────
   READ
   ───────────────────────────────────────────────────────────────────────────── */

/**
 * A stored PDF path, or `null` — `imagePath`'s PDF twin.
 *
 * NULL IS THE STATE OF EVERY ROW THAT PREDATES MIGRATION 0010, and `.catch(null)` reads a
 * value that does not match the generated shape as "no PDF" too, so a row edited outside the
 * application shows the work without its PDF section rather than blanking the page. The
 * tolerance is pinned for `design_works.pdf_file` by name in `__tests__/pdf.test.ts`.
 */
export const pdfPath = z.string().regex(STORED_PDF_PATH_PATTERN).nullable().catch(null);

/* ─────────────────────────────────────────────────────────────────────────────
   LOCALE MAPPING
   ───────────────────────────────────────────────────────────────────────────── */

/** What the public page receives: the URL to hand the viewer. */
export interface LocalePdf {
  /** `/api/media/<stored path>`. */
  src: string;
}

/** The column -> the viewer's source, or `null` for no PDF. The same in both locales. */
export function toLocalePdf(path: string | null): LocalePdf | null {
  return path ? { src: mediaUrl(path) } : null;
}

/* ─────────────────────────────────────────────────────────────────────────────
   THE UPLOAD ENDPOINT'S SUCCESS SHAPE
   ───────────────────────────────────────────────────────────────────────────── */

/**
 * What `POST /api/uploads/pdf` returns on success. Here rather than beside the route for the
 * reason `UploadedImage` gives: the dashboard's uploader reads it, and `modules → app` is not
 * a legal import direction. No page count: reading one means parsing the document, which the
 * visitor's pdf.js does anyway, and nothing on the server needs it.
 */
export interface UploadedPdf {
  /** The stored path, relative to `UPLOAD_DIR`. This is what goes in the column. */
  path: string;
  bytes: number;
}

/* ─────────────────────────────────────────────────────────────────────────────
   WRITE — exact
   ───────────────────────────────────────────────────────────────────────────── */

/**
 * The column on the way in: a path `/api/uploads/pdf` generated, or `null` for none.
 * `imagePathWrite`'s shape — `.nullable()`, and no `.catch`, because tolerance on a write
 * body silently ships garbage.
 */
export const pdfPathWrite = z.string().regex(STORED_PDF_PATH_PATTERN).nullable();
