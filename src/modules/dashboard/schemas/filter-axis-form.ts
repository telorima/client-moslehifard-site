// src/modules/dashboard/schemas/filter-axis-form.ts
/**
 * The axis editor's contract (prompt 24). Same two-schema shape as every editor here: form
 * schemas carrying copy for `zodResolver`, submission schemas carrying none for the Server
 * Actions, which are public endpoints and cannot trust the form.
 *
 * ─── `key` AND `kind` ARE ON THE CREATE SCHEMA AND ON NO OTHER (D2) ───────────────
 * The key is the URL parameter and the key in every record's `filters`; the kind decides how
 * those values are read. Changing either would reinterpret every stored value — the reason a
 * term's `value` is immutable (`./taxonomy-form`). So the update schemas below are the labels
 * and `required` only, and their `strictObject` REFUSES a key or a kind rather than ignoring
 * it: the absence is the enforcement, not a comment.
 */
import { z } from 'zod';
import {
  FILTER_AXIS_KEY_PATTERN,
  RESERVED_FILTER_AXIS_KEYS,
  filterAxisKindEnum,
  type FilterAxisKind,
  type FilterAxisRow,
} from '@/common/schemas/filter-axis';
import { taxonomySubjectEnum } from '@/common/schemas/taxonomy';

/**
 * The key. Lowercase ASCII words and hyphens, starting with a letter — it is a URL parameter,
 * so `region` or `building-type`, never `Region` or `نوع`. Trimmed, because a trailing space
 * is a key that looks like another and matches nothing.
 */
const axisKey = z
  .string()
  .trim()
  .min(1, 'A key is required.')
  .max(32, 'Keep a key under 32 characters.')
  .regex(
    FILTER_AXIS_KEY_PATTERN,
    'Lowercase letters, digits and hyphens, starting with a letter — “region”.',
  )
  .refine(
    key => !RESERVED_FILTER_AXIS_KEYS.includes(key),
    'That key is taken by the list itself — q, sort, dir, title, slug, order, actions and project are reserved.',
  );

/* ── Create — carries copy ────────────────────────────────────────────────────── */

export const filterAxisCreateFormSchema = z.object({
  key: axisKey,
  labelEn: z.string().min(1, 'An English label is required.'),
  labelFa: z.string().min(1, 'A Persian label is required.'),
  kind: filterAxisKindEnum,
  required: z.boolean(),
});

export type FilterAxisCreateFormValues = z.infer<typeof filterAxisCreateFormSchema>;

export const FILTER_AXIS_CREATE_FIELDS = [
  'key',
  'labelEn',
  'labelFa',
  'kind',
  'required',
] as const satisfies ReadonlyArray<keyof FilterAxisCreateFormValues>;

/** A new axis is NOT required by default, so every existing record stays saveable. */
export const EMPTY_FILTER_AXIS: FilterAxisCreateFormValues = {
  key: '',
  labelEn: '',
  labelFa: '',
  kind: 'single',
  required: false,
};

/** The three kinds, in the order the select offers them, with the words it shows. */
export const FILTER_AXIS_KINDS: ReadonlyArray<{ value: FilterAxisKind; label: string }> = [
  { value: 'single', label: 'One term per record' },
  { value: 'multi', label: 'Several terms per record' },
  { value: 'year', label: 'A year' },
];

/* ── Edit — labels and `required` only ────────────────────────────────────────── */

export const filterAxisEditFormSchema = filterAxisCreateFormSchema.pick({
  labelEn: true,
  labelFa: true,
  required: true,
});

export type FilterAxisEditFormValues = z.infer<typeof filterAxisEditFormSchema>;

export const FILTER_AXIS_EDIT_FIELDS = [
  'labelEn',
  'labelFa',
  'required',
] as const satisfies ReadonlyArray<keyof FilterAxisEditFormValues>;

export function toFilterAxisEditValues(axis: FilterAxisRow): FilterAxisEditFormValues {
  return { labelEn: axis.labelEn, labelFa: axis.labelFa, required: axis.required };
}

/* ── The submission schemas — carry no copy ───────────────────────────────────── */

/**
 * `strictObject` throughout. `sortOrder` and `visible` are owned by the drag and the toggle,
 * each with its own action, so a create that accepted either would let one crafted POST add
 * an axis already first and already hidden.
 */
export const filterAxisCreateSubmissionSchema = z.strictObject({
  subject: taxonomySubjectEnum,
  key: axisKey,
  labelEn: z.string().min(1),
  labelFa: z.string().min(1),
  kind: filterAxisKindEnum,
  required: z.boolean(),
});

export const filterAxisUpdateSubmissionSchema = z.strictObject({
  id: z.number().int().positive(),
  labelEn: z.string().min(1),
  labelFa: z.string().min(1),
  required: z.boolean(),
});

export const filterAxisVisibilitySubmissionSchema = z.strictObject({
  id: z.number().int().positive(),
  visible: z.boolean(),
});
