// @vitest-environment node
/**
 * The form schema and the submission schema must judge every payload the same way.
 *
 * ─── WHY THIS FILE EXISTS ─────────────────────────────────────────────────────────
 * Prompt 5 shipped exactly this bug once: `modules/contact/schemas/contact-form.ts` carried
 * `min(10)` on the message body and the action behind it inherited `min(1)`, so a
 * nine-character message was accepted by the server the form had just refused. Nothing
 * errored. The two schemas simply disagreed, and the disagreement was invisible because each
 * one was correct on its own.
 *
 * Two schemas are still the right design — a form schema carries user-facing copy and a wire
 * schema must not — so the answer is not to merge them but to assert they agree. This is the
 * assertion.
 *
 * They are allowed to differ in exactly two places, and both are asserted separately below
 * rather than waived:
 *
 *  - **An empty filter value.** ~~The year~~ — prompt 24 moved the year into `filters` as the
 *    string both sides keep. What differs is a cleared select or year input: the form keeps
 *    its `['']` (the control needs its value), the submission drops it, because "no value" is
 *    stored as no key. They must still accept and reject the same payloads.
 *  - **Unknown keys.** The submission schema is `strictObject` and refuses them, because on
 *    the server an unexpected key is a mass-assignment attempt. The form schema strips them,
 *    because on the client it is not a security boundary and failing a whole form over a key
 *    react-hook-form added itself would break the form with no visible cause.
 */
import { describe, expect, it } from 'vitest';
import { projectTypeValues } from '@/common/schemas/enums';
import {
  EMPTY_PROJECT_FORM,
  PROJECT_FORM_FIELDS,
  PROJECT_LOCALE_FIELDS,
  projectFormSchema,
  projectSubmissionSchema,
  toProjectColumns,
} from '../schemas/project-form';

/**
 * The axis values are one `filters` object since prompt 24, spelled out here because
 * `EMPTY_PROJECT_FORM` leaves it empty — the create form fills it from the axes it is given.
 * Which keys exist and which are required is a table lookup (`requireFilters` in the browser,
 * `checkFilters` on the server), so neither static schema demands any.
 */
const VALID = {
  ...EMPTY_PROJECT_FORM,
  slug: 'qeytarieh-08-residence',
  filters: { type: ['Residential'], status: ['Completed'], scale: ['Medium'], year: ['2021'] },
  titleEn: 'Qeytarieh 08 Residence',
  // REQUIRED IN BOTH LANGUAGES since prompt 14, so a valid payload carries both halves.
  titleFa: 'خانه قیطریه ۰۸',
};
const filters = (patch: Record<string, unknown>) => ({
  ...VALID,
  filters: { ...VALID.filters, ...patch },
});

/** Does each schema accept this payload? They must always answer identically. */
const verdicts = (payload: unknown) => ({
  form: projectFormSchema.safeParse(payload).success,
  submission: projectSubmissionSchema.safeParse(payload).success,
});

describe('the two schemas agree', () => {
  const cases: Array<[string, unknown]> = [
    ['a complete valid record', VALID],
    ['an empty slug', { ...VALID, slug: '' }],
    ['a slug with spaces', { ...VALID, slug: 'not a slug' }],
    ['a slug with capitals', { ...VALID, slug: 'Qeytarieh-08' }],
    ['a slug with a trailing hyphen', { ...VALID, slug: 'qeytarieh-' }],
    ['a slug with a double hyphen', { ...VALID, slug: 'a--b' }],
    ['an empty English title', { ...VALID, titleEn: '' }],
    // Both REFUSE these two since prompt 14 — the agreement is what is asserted, and the
    // verdict itself is pinned by `schemas/__tests__/image.test.ts`.
    ['an empty PERSIAN title', { ...VALID, titleFa: '' }],
    ['a whitespace-only Persian title', { ...VALID, titleFa: '   ' }],
    ['every OPTIONAL Persian field empty', { ...VALID, blurbFa: '', descriptionFa: '' }],
    // Prompt 24: the axes are rows, so both static schemas accept any axis-shaped key and any
    // string value; what they must never do is disagree. The refusals that need the tables
    // (an unknown term, a missing required axis, a bad year) are `checkFilters`', pinned in
    // `common/services/__tests__/filter-issues.test.ts`.
    ['no filters at all', { ...VALID, filters: {} }],
    ['no types at all', filters({ type: [] })],
    ['a type outside the taxonomy', filters({ type: ['Submarine'] })],
    ['a status outside the taxonomy', filters({ status: ['Demolished'] })],
    ['a cleared status select', filters({ status: [''] })],
    ['an axis the owner added', filters({ region: ['north'] })],
    ['an axis key with capitals', filters({ Type: ['Residential'] })],
    ['an axis key with a space', filters({ 'building type': ['x'] })],
    ['a value that is not a list', filters({ type: 'Residential' })],
    ['a list holding a number', filters({ year: [2021] })],
    ['no filters key', { ...VALID, filters: undefined }],
    // The retired fixed fields: the form strips them, the submission refuses them — the
    // unknown-key asymmetry below, not a disagreement about the record.
    ['a missing key', { slug: 'a-house' }],
  ];

  for (const [name, payload] of cases) {
    it(`judges ${name} the same way`, () => {
      const { form, submission } = verdicts(payload);
      expect({ form, submission }).toEqual({ form: submission, submission });
    });
  }

  it('accepts every type the archive was seeded with, on both sides', () => {
    // Under the `type` axis's key since prompt 24.
    // A value the seed writes as a term but a schema rejects would make a whole category of
    // project uncreatable, and the only symptom would be a 422 on a checkbox the form
    // offered. `projectTypeValues` is no longer the enforcement point — it is what
    // `scripts/seed-taxonomy.ts` writes into `taxonomy_terms` — so this asserts the schemas
    // stay out of the way of every term the studio starts with.
    for (const type of projectTypeValues) {
      const { form, submission } = verdicts(filters({ type: [type] }));
      expect({ type, form, submission }).toEqual({ type, form: true, submission: true });
    }
  });

  it('neither schema enforces the taxonomy any more, and that is deliberate', () => {
    // Pinning the MOVE, not just its consequence. Re-adding a `z.enum` here would make a term
    // the studio added five minutes ago un-saveable, and this test is what would fail —
    // rather than a 422 nobody can explain, on a value the form itself offered.
    const invented = filters({
      status: ['Mothballed'],
      scale: ['Enormous'],
      type: ['Submarine'],
    });
    expect(projectFormSchema.safeParse(invented).success).toBe(true);
    expect(projectSubmissionSchema.safeParse(invented).success).toBe(true);
  });
});

describe('unknown keys — the one asymmetry, and it is deliberate', () => {
  const withExtra = { ...VALID, sortOrder: -999 };

  it('the SUBMISSION schema REJECTS a retired fixed field (prompt 24)', () => {
    for (const retired of [{ types: ['Residential'] }, { year: '2021' }, { locationEn: '' }]) {
      expect(projectSubmissionSchema.safeParse({ ...VALID, ...retired }).success).toBe(false);
    }
  });

  it('the SUBMISSION schema REJECTS an unknown key', () => {
    // `strictObject`. An unexpected key on a write is tampering or a mass-assignment attempt,
    // not an additive release to tolerate — and `sortOrder` is the concrete case: it is
    // deliberately not a form field, because position belongs to the reorder control, so a
    // payload carrying one was hand-made.
    expect(projectSubmissionSchema.safeParse(withExtra).success).toBe(false);
  });

  it('the FORM schema strips it instead, and that is correct', () => {
    // `z.object`. A form schema is not a security boundary and must not behave like one:
    // react-hook-form's value object is assembled by the library, and a resolver that failed
    // the whole form over a key the library added would break the form with no visible cause.
    // Stripping is right on the client for the same reason rejecting is right on the server.
    const parsed = projectFormSchema.safeParse(withExtra);
    expect(parsed.success).toBe(true);
    expect(parsed.data).not.toHaveProperty('sortOrder');
  });
});

describe('an empty filter value, the one deliberate difference (prompt 24)', () => {
  it('is kept by the form and dropped by the submission', () => {
    const payload = filters({ status: [''], scale: ['  '] });
    // The control holds its `''`; "no value" is stored as NO KEY, the migration's spelling.
    expect(projectFormSchema.parse(payload).filters.status).toEqual(['']);
    const stored = projectSubmissionSchema.parse(payload).filters;
    expect(stored).not.toHaveProperty('status');
    expect(stored).not.toHaveProperty('scale');
    expect(stored.type).toEqual(['Residential']);
  });

  it('keeps the year the string both sides hold — never a number, never coerced', () => {
    expect(projectSubmissionSchema.parse(VALID).filters.year).toEqual(['2021']);
  });
});

/**
 * ~~`withPersianFallback`~~ `toProjectColumns` — RENAMED WITH THE BEHAVIOUR (prompt 14).
 *
 * These four cases used to assert the opposite of three of them: that an empty Persian
 * column was filled with its English counterpart on the way to the database. That decision
 * is reversed, so they assert the reversal rather than being deleted — a test that quietly
 * disappears with a behaviour leaves nothing pinning what replaced it.
 */
describe('toProjectColumns', () => {
  const parsed = () => projectSubmissionSchema.parse({ ...VALID, blurbEn: 'Blurb.' });

  it('leaves an empty OPTIONAL Persian column empty rather than copying the English one', () => {
    const payload = toProjectColumns(parsed());
    expect(payload.blurbFa).toBe('');
    expect(payload.blurbEn).toBe('Blurb.');
  });

  it('leaves a real Persian value alone, including its zero-width characters', () => {
    // Several seeded Persian values carry meaningful zero-width non-joiners, and trimming
    // stored content is how those get quietly damaged. Nothing here trims a stored value.
    const withZwnj = 'خانه‌ها';
    const payload = toProjectColumns(
      projectSubmissionSchema.parse({ ...VALID, titleFa: withZwnj }),
    );
    expect(payload.titleFa).toBe(withZwnj);
  });

  it('cannot be reached at all with an empty required Persian value', () => {
    // The schema refuses first, which is what makes the mapper's job "copy the values" and
    // not "decide what an empty one means".
    expect(projectSubmissionSchema.safeParse({ ...VALID, titleFa: '' }).success).toBe(false);
  });

  it('never emits sortOrder — position is not the form’s to set', () => {
    expect(toProjectColumns(parsed())).not.toHaveProperty('sortOrder');
  });
});

describe('the form’s own metadata', () => {
  it('lists every field the schema declares, so applyFieldErrors can bind all of them', () => {
    // A field missing from this list has its server error silently redirected to the
    // form-level region, where the reader cannot tell which input to fix.
    expect([...PROJECT_FORM_FIELDS].sort()).toEqual(Object.keys(projectFormSchema.shape).sort());
  });

  it('names both halves of every translated pair, and both are real fields', () => {
    // This is what makes it structurally impossible to add the English half of a translated
    // column and forget the Persian one.
    for (const pair of PROJECT_LOCALE_FIELDS) {
      expect(PROJECT_FORM_FIELDS).toContain(pair.en);
      expect(PROJECT_FORM_FIELDS).toContain(pair.fa);
      expect(pair.en.endsWith('En')).toBe(true);
      expect(pair.fa.endsWith('Fa')).toBe(true);
      expect(pair.en.slice(0, -2)).toBe(pair.fa.slice(0, -2));
    }
  });

  it('seeds every field with a non-undefined default, so no input mounts uncontrolled', () => {
    for (const field of PROJECT_FORM_FIELDS) {
      expect(EMPTY_PROJECT_FORM[field]).toBeDefined();
    }
  });
});
