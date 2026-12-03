// src/modules/dashboard/schemas/home-backdrop-form.ts
/**
 * The "Front page background" form's contract (prompt 46) — the `home_backdrop` singleton,
 * edited in a section of `/dashboard/index-cards`. Two picture fields, saved as a whole.
 * No create and no delete: the first save INSERTS row 1 (the repository upserts).
 *
 * The shipped photographs are NOT defaulted into the fields: they live under `public/`, not
 * in the upload store, and `imagePathField` accepts only an upload path. Each field shows its
 * shipped file through `ImageUploadField`'s `fallbackPreview` while its value stays `''`, and
 * `''` saves as NULL — the shipped file again. So clearing a field returns that theme to it.
 *
 * No alt text and no `requireAltWithImage`: the backdrop is decorative (`alt=""`); see
 * `@/common/schemas/home-backdrop`.
 */
import { z } from 'zod';
import type { HomeBackdropRow, HomeBackdropWrite } from '@/common/schemas/home-backdrop';
import { imagePathField, toNullablePath } from './image';

const FIELDS = {
  nightImage: imagePathField,
  dayImage: imagePathField,
};

/* ────────────────────────────────────────────────────────────────────────────────
   The form schema and the submission schema — the same fields and the same rules;
   the submission refuses any key the form does not send.
   ──────────────────────────────────────────────────────────────────────────────── */

export const homeBackdropFormSchema = z.object(FIELDS);

export type HomeBackdropFormValues = z.infer<typeof homeBackdropFormSchema>;

export const homeBackdropSubmissionSchema = z.strictObject(FIELDS);

export type HomeBackdropSubmission = z.output<typeof homeBackdropSubmissionSchema>;

export const HOME_BACKDROP_FORM_FIELDS = Object.keys(FIELDS) as ReadonlyArray<
  keyof HomeBackdropFormValues
>;

/** Both fields empty: both themes on their shipped photograph. */
export const EMPTY_HOME_BACKDROP_FORM: HomeBackdropFormValues = { nightImage: '', dayImage: '' };

/** `null` -> `''`: the form holds a path as a string, so a controlled input never flips. */
export function toHomeBackdropFormValues(row: HomeBackdropRow | null): HomeBackdropFormValues {
  return { nightImage: row?.nightImage ?? '', dayImage: row?.dayImage ?? '' };
}

/** The parsed submission -> the upsert. `''` is NULL, the shipped file. */
export function toHomeBackdropColumns(input: HomeBackdropSubmission): HomeBackdropWrite {
  return {
    nightImage: toNullablePath(input.nightImage),
    dayImage: toNullablePath(input.dayImage),
  };
}
