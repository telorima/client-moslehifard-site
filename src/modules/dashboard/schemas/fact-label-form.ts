// src/modules/dashboard/schemas/fact-label-form.ts
/**
 * The "Fact labels" editor's contract (prompt 21). The two-schema shape of every editor
 * here — a form schema with copy for `zodResolver`, a submission schema without it for the
 * action — and the shape of `./taxonomy-form` in particular, minus the immutable `value`: a
 * record names a label by id, so both texts can change freely.
 *
 * Both labels are required. A label with no Persian would print its row on `/fa` with an
 * empty key, which is exactly the half-translated page AGENTS.md's "required means
 * required" exists to refuse.
 */
import { z } from 'zod';
import type { FactLabelRow } from '@/common/schemas/fact-label';
import { requiredText } from './shared';

/** Short on purpose: a label is the left-hand column of a facts table. */
const LABEL_MAX = 64;

/* ── The form — carries copy ──────────────────────────────────────────────────── */

export const factLabelFormSchema = z.object({
  labelEn: requiredText('An English label is required.').pipe(
    z.string().max(LABEL_MAX, 'Keep a label under 64 characters.'),
  ),
  labelFa: requiredText('A Persian label is required.').pipe(
    z.string().max(LABEL_MAX, 'Keep a label under 64 characters.'),
  ),
});

export type FactLabelFormValues = z.infer<typeof factLabelFormSchema>;

export const FACT_LABEL_FIELDS = ['labelEn', 'labelFa'] as const satisfies ReadonlyArray<
  keyof FactLabelFormValues
>;

export const EMPTY_FACT_LABEL: FactLabelFormValues = { labelEn: '', labelFa: '' };

export function toFactLabelFormValues(label: FactLabelRow): FactLabelFormValues {
  return { labelEn: label.labelEn, labelFa: label.labelFa };
}

/* ── The submission schemas — carry no copy ───────────────────────────────────── */

const labelText = requiredText('required').pipe(z.string().max(LABEL_MAX));

/**
 * `strictObject` throughout. `sortOrder` and `visible` belong to the drag and the checkbox,
 * each with its own action, so a create carrying either is refused rather than obeyed.
 */
export const factLabelCreateSubmissionSchema = z.strictObject({
  labelEn: labelText,
  labelFa: labelText,
});

export const factLabelUpdateSubmissionSchema = z.strictObject({
  id: z.number().int().positive(),
  labelEn: labelText,
  labelFa: labelText,
});

export const factLabelVisibilitySubmissionSchema = z.strictObject({
  id: z.number().int().positive(),
  visible: z.boolean(),
});
