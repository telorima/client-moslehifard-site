// src/modules/dashboard/schemas/pdf.ts
/**
 * The PDF half of the design-work editor (prompt 27): what the form holds for the work's one
 * PDF. The image half is `./image`, the video half `./video`, and this follows them.
 *
 * The VALUE is the stored path as a string, `''` for none — `imagePathField`'s shape, so the
 * uploader is a form-tier field whose value react-hook-form owns and `isValid` sees. On the
 * way out, `toNullablePath` (`./image`) turns `''` into `null`, the column's "no PDF".
 */
import { z } from 'zod';
import { STORED_PDF_PATH_PATTERN } from '@/common/constants/uploads';

/** `''` (no PDF) or a path `/api/uploads/pdf` generated. Carries copy, so it is a FORM schema. */
export const pdfPathField = z
  .string()
  .refine(
    value => value === '' || STORED_PDF_PATH_PATTERN.test(value),
    'That is not an uploaded PDF path.',
  );
