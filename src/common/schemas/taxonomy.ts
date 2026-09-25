// src/common/schemas/taxonomy.ts
/**
 * The contract for `taxonomy_terms` — the table that made every closed axis editable.
 *
 * ─── ~~WHAT IS STILL A CONSTANT HERE, AND WHY~~ REVERSED IN PROMPT 24 ─────────────
 * ~~`subject` and `axis` are `z.enum`s and stay that way … a new one is a schema change, a
 * migration and a screen.~~ `subject` is still a `z.enum` — a subject is a content TABLE. The
 * AXIS is not any more: axes are rows of `filter_axes` (`./filter-axis`), an editor adds one
 * on the subject's list page, and a record's values live in its `filters` JSON column rather
 * than in a column per axis. So `taxonomyAxisValues`, `SUBJECT_AXES`, `AXIS_TERM_GROUP` and
 * `AXIS_LABEL` are gone: which axes a subject has, in what order and under which label is a
 * read of that table, and a term's `axis` is checked against it at write time — it must name
 * an axis of the term's subject whose kind is `single` or `multi` (`createTaxonomyTerm`).
 *
 * ─── READ SCHEMA: TOLERANT LEAVES, STRICT SHAPE ───────────────────────────────────
 * `subject` and `axis` are parsed as plain strings on the way OUT rather than as their
 * enums, for the same reason `enums.ts` gives for content rows: a row written by a database
 * shell, or left behind by a subject this app no longer has, must not throw a `ZodError`
 * that blanks the whole editor. Callers filter by subject explicitly, so an unrecognized
 * one is simply never selected — invisible, not fatal.
 *
 * The WRITE schemas are exact, because a write is where the vocabulary is enforced.
 */
import { z } from 'zod';
import { pickLocale, type Locale } from './locale';

/* ────────────────────────────────────────────────────────────────────────────────
   Subjects and axes
   ──────────────────────────────────────────────────────────────────────────────── */

export const taxonomySubjectValues = ['project', 'design', 'media'] as const;

export const taxonomySubjectEnum = z.enum(taxonomySubjectValues);

export type TaxonomySubject = (typeof taxonomySubjectValues)[number];

/* ────────────────────────────────────────────────────────────────────────────────
   The row
   ──────────────────────────────────────────────────────────────────────────────── */

export const taxonomyTermRowSchema = z.object({
  id: z.number(),
  // Plain strings on the read side — see the header.
  subject: z.string(),
  axis: z.string(),
  value: z.string(),
  labelEn: z.string(),
  labelFa: z.string(),
  sortOrder: z.number(),
  visible: z.boolean(),
  createdAt: z.date(),
  updatedAt: z.date(),
});

export type TaxonomyTermRow = z.infer<typeof taxonomyTermRowSchema>;

/* ────────────────────────────────────────────────────────────────────────────────
   The writes — exact
   ──────────────────────────────────────────────────────────────────────────────── */

/**
 * `value` is required at CREATE and appears in no update schema below, and that asymmetry is
 * the resolved open decision (AGENTS.md): a term's wire value is immutable. Renaming it
 * would have to rewrite every content row holding the old string inside the same
 * transaction, and a partial rename is data corruption behind a green toast. The labels
 * carry any change an editor wants to make.
 */
export const taxonomyTermCreateSchema = z.object({
  subject: taxonomySubjectEnum,
  /** An axis KEY. Whether it names a term axis of `subject` is checked by the service. */
  axis: z.string().min(1),
  value: z.string().min(1),
  labelEn: z.string().min(1),
  labelFa: z.string().min(1),
  sortOrder: z.number().int(),
  visible: z.boolean(),
});

export type TaxonomyTermCreate = z.infer<typeof taxonomyTermCreateSchema>;

/** Every field optional: the reorder writes only `sortOrder`, the toggle only `visible`. */
export const taxonomyTermUpdateSchema = taxonomyTermCreateSchema
  .omit({ subject: true, axis: true, value: true })
  .partial();

export type TaxonomyTermUpdate = z.infer<typeof taxonomyTermUpdateSchema>;

/* ────────────────────────────────────────────────────────────────────────────────
   Reading a term
   ──────────────────────────────────────────────────────────────────────────────── */

/**
 * One option on a public filter rail.
 *
 * `label` is `null` when the value has no term — a row carrying a value nobody has declared,
 * which must stay visible rather than vanish. The rail degrades that to the message catalog
 * and then to the raw value, which is the same three-step the i18n layer already documents
 * for `term()`. Resolving it HERE would need the dictionary, and this layer has no copy in it.
 */
export interface TermOption {
  value: string;
  label: string | null;
}

/** The label a term shows in one locale. The pair is a column pair, so this is a pick. */
export function termLabel(
  term: Pick<TaxonomyTermRow, 'labelEn' | 'labelFa'>,
  locale: Locale,
): string {
  return pickLocale(locale, term.labelEn, term.labelFa);
}
