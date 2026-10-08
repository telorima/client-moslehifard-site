// @vitest-environment node
/**
 * The write actions, tested at the trust boundary.
 *
 * Every assertion here is about what an action does with input a caller controls, and about
 * the two things that are invisible in every other kind of test:
 *
 *  1. **That an unauthorized call touches NOTHING.** Asserting the 401 alone is not enough —
 *     a 401 returned after the write has already happened is still a breach, and it looks
 *     identical from the outside. So every one of these also asserts the service was never
 *     called.
 *  2. **Which cache tags were purged.** A missing `updateTag` produces no error, no failed
 *     test and no symptom until somebody notices the public site is stale. `next/cache` is
 *     mocked so the exact strings can be asserted, and they are compared against the same
 *     `cache-tags` vocabulary the READ side sets them with — a test that hardcoded
 *     `'projects'` would keep passing through a rename that broke the app.
 *
 * The service layer is mocked, so this is the action's own logic and nothing below it.
 */
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { CACHE_TAGS, projectTag } from '@/common/services/cache-tags';
import type { ProjectRow } from '@/common/schemas/project';

const updateTag = vi.fn();
const revalidateTagSpy = vi.fn();

const createProject = vi.fn();
const updateProject = vi.fn();
const deleteProject = vi.fn();
const moveProject = vi.fn();
const getProjectRowById = vi.fn();

const readSession = vi.fn();
const filterIssues = vi.fn();
const unknownFactLabelErrors = vi.fn();

vi.mock('next/cache', () => ({
  updateTag: (...args: unknown[]) => updateTag(...args),
  revalidateTag: (...args: unknown[]) => revalidateTagSpy(...args),
}));

vi.mock('@/common/services/project-service', () => ({
  createProject: (...args: unknown[]) => createProject(...args),
  updateProject: (...args: unknown[]) => updateProject(...args),
  deleteProject: (...args: unknown[]) => deleteProject(...args),
  moveProject: (...args: unknown[]) => moveProject(...args),
  getProjectRowById: (...args: unknown[]) => getProjectRowById(...args),
}));

vi.mock('@/common/services/session', () => ({
  readSession: () => readSession(),
}));

/**
 * The taxonomy service is mocked like every other service here: this file tests the ACTION's
 * own logic, and reaching the real one would open a database connection. `filterIssues`
 * (prompt 24) resolving to `[]` is "every key is an axis and every value a term" — the case
 * the write path takes. Its rules are pinned against a real database in
 * `common/services/__tests__/filter-issues.test.ts`.
 */
vi.mock('@/common/services/taxonomy-service', () => ({
  filterIssues: (...args: unknown[]) => filterIssues(...args),
}));

/** The fact-label lookup (prompt 21), mocked for the same reason: it reads a table. */
vi.mock('@/common/services/fact-label-service', () => ({
  unknownFactLabelErrors: (...args: unknown[]) => unknownFactLabelErrors(...args),
}));

const { createProjectAction, deleteProjectAction, moveProjectAction, updateProjectAction } =
  await import('../actions/project-actions');

/**
 * A payload the form could actually produce. The axis values are one `filters` object since
 * prompt 24; the year is a STRING inside it, as the number input and the column both have it.
 */
const FILTERS = {
  type: ['Residential'],
  status: ['Completed'],
  scale: ['Medium'],
  year: ['2021'],
};

const VALID = {
  slug: 'qeytarieh-08-residence',
  filters: FILTERS,
  titleEn: 'Qeytarieh 08 Residence',
  titleFa: 'خانه قیطریه ۰۸',
  blurbEn: 'A house on a north-facing slope.',
  blurbFa: '',
  descriptionEn: '',
  descriptionFa: '',
  // No photograph — the state of every seeded record, and the one the generated-drawing
  // fallback has to keep working in. `strictObject` requires the keys to be present.
  coverImage: '',
  coverAltEn: '',
  coverAltFa: '',
  gallery: [],
  credits: [],
};

const row = (overrides: Partial<ProjectRow> = {}): ProjectRow =>
  ({
    id: 7,
    slug: 'qeytarieh-08-residence',
    filters: FILTERS,
    sortOrder: 0,
    titleEn: 'Qeytarieh 08 Residence',
    titleFa: 'خانه قیطریه ۰۸',
    blurbEn: '',
    blurbFa: '',
    descriptionEn: '',
    descriptionFa: '',
    createdAt: new Date('2024-01-01'),
    updatedAt: new Date('2024-01-01'),
    ...overrides,
  }) as ProjectRow;

const signedIn = () =>
  readSession.mockResolvedValue({ status: 'valid', session: { sub: 'admin', iat: 0, exp: 0 } });

/** Every service mock, so "did the database get touched" is one assertion. */
const everyWrite = () => [createProject, updateProject, deleteProject, moveProject];

beforeEach(() => {
  vi.clearAllMocks();
  // Every value is a declared term unless a test says otherwise.
  filterIssues.mockResolvedValue([]);
  unknownFactLabelErrors.mockResolvedValue({});
  signedIn();
  createProject.mockResolvedValue(row());
  updateProject.mockResolvedValue(row());
  deleteProject.mockResolvedValue(true);
  moveProject.mockResolvedValue(null);
  getProjectRowById.mockResolvedValue(row());
});

/* ══════════════════════════════════════════════════════════════════════════════════ *
 *  Authorization                                                                      *
 * ══════════════════════════════════════════════════════════════════════════════════ */

describe('authorization', () => {
  /**
   * Every session state that is not `valid`, because they must all answer identically. An
   * action that returned a different status for an expired cookie than for a forged one
   * would be telling a forger how close they got.
   */
  const anonymous = [
    { status: 'anonymous' },
    { status: 'expired' },
    { status: 'invalid', reason: 'bad-signature' },
    { status: 'invalid', reason: 'malformed' },
  ] as const;

  for (const session of anonymous) {
    it(`refuses every write with 401 when the session is ${session.status}/${'reason' in session ? session.reason : '—'}`, async () => {
      readSession.mockResolvedValue(session);

      const results = await Promise.all([
        createProjectAction(VALID),
        updateProjectAction(7, VALID),
        deleteProjectAction(7),
        moveProjectAction({ id: 7, afterId: null }),
      ]);

      for (const result of results) expect(result).toEqual({ ok: false, status: 401 });

      // THE ASSERTION THAT MATTERS. A 401 returned after the write already happened looks
      // identical from the outside and is still a breach.
      for (const write of everyWrite()) expect(write).not.toHaveBeenCalled();
      expect(updateTag).not.toHaveBeenCalled();
    });
  }

  it('checks the session BEFORE parsing, so an anonymous caller learns nothing about the shape', async () => {
    readSession.mockResolvedValue({ status: 'anonymous' });

    // Garbage that would fail validation loudly. The answer is still a bare 401 with no
    // body — no field names, no hint about what the endpoint accepts.
    const result = await createProjectAction({ nonsense: true });

    expect(result).toEqual({ ok: false, status: 401 });
    expect(result).not.toHaveProperty('body');
  });
});

/* ══════════════════════════════════════════════════════════════════════════════════ *
 *  Validation                                                                         *
 * ══════════════════════════════════════════════════════════════════════════════════ */

describe('validation', () => {
  it('answers 422 with FIELD-KEYED errors for a bad slug, and writes nothing', async () => {
    const result = await createProjectAction({ ...VALID, slug: 'Not A Slug' });

    expect(result.ok).toBe(false);
    if (result.ok) throw new Error('unreachable');
    expect(result.status).toBe(422);
    // The shape the form binds against: one key per field, which is what lets the message
    // land on the input instead of in a form-level sentence nobody can act on.
    expect(result.body).toHaveProperty('slug');
    expect(createProject).not.toHaveBeenCalled();
    expect(updateTag).not.toHaveBeenCalled();
  });

  it('names EVERY offending field, not just the first', async () => {
    // `Type` is not an axis KEY shape (keys are lowercase), so the schema refuses `filters`
    // itself before any lookup runs.
    const result = await updateProjectAction(7, {
      ...VALID,
      slug: '',
      titleEn: '',
      filters: { Type: ['Residential'] },
    });

    if (result.ok) throw new Error('unreachable');
    expect(result.status).toBe(422);
    const body = result.body as Record<string, string[]>;
    // A form binds all of them at once; reporting one at a time makes a sixteen-field form
    // a sixteen-round-trip form.
    expect(Object.keys(body).sort()).toEqual(['filters', 'slug', 'titleEn']);
    expect(updateProject).not.toHaveBeenCalled();
  });

  it('rejects an unknown key — a crafted POST cannot smuggle a column in', async () => {
    // `sortOrder` is deliberately not a form field: position is owned by the reorder
    // control. `strictObject` is what stops a hand-made request from setting it anyway.
    const result = await createProjectAction({ ...VALID, sortOrder: -999 });

    expect(result.ok).toBe(false);
    expect(createProject).not.toHaveBeenCalled();
  });

  /** An axis as `filterIssues` returns it on an issue. */
  const axis = (key: string, kind: 'single' | 'multi' | 'year') => ({
    id: 1,
    subject: 'project',
    key,
    labelEn: key,
    labelFa: key,
    kind,
    required: true,
    sortOrder: 0,
    visible: true,
    createdAt: new Date(),
    updatedAt: new Date(),
  });

  it('rejects a type with no term, 422 on the control that shows the axis, and writes nothing', async () => {
    /**
     * THE CHECK THAT REPLACED `z.enum` — and, since prompt 24, the fixed axis columns. The
     * axes and their terms are rows, so the check is a table lookup (`filterIssues`) and this
     * drives the lookup. The two things worth asserting are unchanged: the answer is a 422
     * NAMING THE FIELD — for a multi axis the checkbox group at `filters.type` — so
     * `RecordForm` binds it to the control, and NOTHING IS WRITTEN.
     */
    filterIssues.mockResolvedValue([
      { axis: axis('type', 'multi'), key: 'type', message: '“Submarine” is not a “Type” term.' },
    ]);

    const result = await createProjectAction({
      ...VALID,
      filters: { ...FILTERS, type: ['Submarine'] },
    });

    if (result.ok) throw new Error('unreachable');
    expect(result.status).toBe(422);
    expect(result.body).toEqual({ 'filters.type': ['“Submarine” is not a “Type” term.'] });
    expect(createProject).not.toHaveBeenCalled();
    expect(updateTag).not.toHaveBeenCalled();
  });

  it('files a single or year axis under its first item — where the select or input binds', async () => {
    filterIssues.mockResolvedValue([
      { axis: axis('status', 'single'), key: 'status', message: 'Choose a value for “Status”.' },
      { axis: null, key: 'region', message: '“region” is not a filter of this record.' },
    ]);

    const result = await updateProjectAction(7, VALID);

    if (result.ok) throw new Error('unreachable');
    expect(result.status).toBe(422);
    // A key that names no axis has no control, so it lands on `filters` itself.
    expect(Object.keys(result.body as object).sort()).toEqual(['filters', 'filters.status.0']);
    expect(updateProject).not.toHaveBeenCalled();
  });

  it('asks about the record’s whole filters object, for this subject', async () => {
    // A wrong subject here is invisible: the lookup would still answer, about the wrong axes.
    await createProjectAction(VALID);

    expect(filterIssues).toHaveBeenCalledWith('project', FILTERS);
  });

  it('drops the empty value a cleared select or year input sends, before the check', async () => {
    // A cleared control posts `['']`; "no value" is stored as no key, the migration's spelling.
    await createProjectAction({ ...VALID, filters: { ...FILTERS, scale: [''] } });

    const { scale: _scale, ...rest } = FILTERS;
    void _scale;
    expect(filterIssues).toHaveBeenCalledWith('project', rest);
    expect(createProject).toHaveBeenCalledWith(expect.objectContaining({ filters: rest }));
  });

  it('REFUSES the retired fixed fields — strictObject, not ignored (prompt 24, D3)', async () => {
    for (const retired of [
      { types: ['Residential'] },
      { status: 'Completed' },
      { year: '2021' },
      { area: '1,450 m²' },
      { locationEn: 'Tehran' },
      { clientFa: '' },
    ]) {
      const result = await createProjectAction({ ...VALID, ...retired });
      expect(result.ok).toBe(false);
    }
    expect(createProject).not.toHaveBeenCalled();
  });
});

/* ══════════════════════════════════════════════════════════════════════════════════ *
 *  The write path, and the tags                                                       *
 * ══════════════════════════════════════════════════════════════════════════════════ */

describe('the fact rows (prompt 21)', () => {
  const ROW = { labelId: 1, valueEn: 'Mansoureh Moslehi', valueFa: 'منصوره مصلحی' };

  it('refuses a label id that names no fact label: 422 on `credits`, and writes nothing', async () => {
    // The schema proves the id is a positive integer; only the table can say it is a label.
    unknownFactLabelErrors.mockResolvedValue({
      credits: [
        'Fact label #99 does not exist. Add it under Fact labels first, or remove the row.',
      ],
    });

    const result = await createProjectAction({ ...VALID, credits: [{ ...ROW, labelId: 99 }] });

    if (result.ok) throw new Error('unreachable');
    expect(result.status).toBe(422);
    expect(result.body).toHaveProperty('credits');
    expect(unknownFactLabelErrors).toHaveBeenCalledWith([{ ...ROW, labelId: 99 }]);
    expect(createProject).not.toHaveBeenCalled();
    expect(updateTag).not.toHaveBeenCalled();
  });

  it('ACCEPTS a row with a value in one language only (prompt 24, D1)', async () => {
    // ~~required means required~~ — reversed for fact rows: the imported data is one-sided.
    for (const credits of [[{ ...ROW, valueFa: '' }], [{ ...ROW, valueEn: '' }]]) {
      const result = await updateProjectAction(7, { ...VALID, credits });
      expect(result.ok).toBe(true);
    }
    expect(updateProject).toHaveBeenCalledTimes(2);
  });

  it('refuses a row with NO value in either language — whitespace is empty', async () => {
    const result = await updateProjectAction(7, {
      ...VALID,
      credits: [{ ...ROW, valueEn: '   ', valueFa: '' }],
    });

    if (result.ok) throw new Error('unreachable');
    expect(result.status).toBe(422);
    expect(result.body).toHaveProperty('credits');
    expect(updateProject).not.toHaveBeenCalled();
  });

  it('refuses a row carrying a key the schema does not know', async () => {
    const result = await createProjectAction({ ...VALID, credits: [{ ...ROW, label: 'Lead' }] });

    expect(result.ok).toBe(false);
    expect(createProject).not.toHaveBeenCalled();
  });

  it('writes a valid row through to the service, one list for both languages', async () => {
    const result = await createProjectAction({ ...VALID, credits: [ROW] });

    expect(result.ok).toBe(true);
    expect(createProject).toHaveBeenCalledWith(expect.objectContaining({ credits: [ROW] }));
  });
});

describe('updateProjectAction', () => {
  it('writes the row and purges BOTH the collection and the instance tag', async () => {
    const result = await updateProjectAction(7, VALID);

    expect(result).toEqual({ ok: true, data: { slug: 'qeytarieh-08-residence' } });
    expect(updateProject).toHaveBeenCalledTimes(1);
    expect(updateProject).toHaveBeenCalledWith(7, expect.objectContaining({ filters: FILTERS }));

    // The exact strings, read from the same vocabulary the read side sets them with. A tag
    // purged under a name that was never set is a silent no-op.
    expect(updateTag).toHaveBeenCalledWith(CACHE_TAGS.projects);
    expect(updateTag).toHaveBeenCalledWith(projectTag('qeytarieh-08-residence'));
    expect(updateTag).toHaveBeenCalledTimes(2);
  });

  it('keeps the year the string a number input sends — `filters` stores it as one', async () => {
    // ~~converts the year to a number~~ — prompt 24: the year is a value in `filters`, which
    // holds strings (what a URL carries), not the retired integer column.
    await updateProjectAction(7, VALID);
    const [, payload] = updateProject.mock.calls[0] as [number, { filters: { year: unknown } }];
    expect(payload.filters.year).toEqual(['2021']);
  });

  /**
   * ~~fills an empty Persian field with its English counterpart~~ REVERSED IN PROMPT 14.
   *
   * These two cases asserted the fallback. They assert its absence instead of being
   * deleted: a behaviour whose test disappears with it has nothing left that would notice
   * it coming back, and `withPersianFallback` is exactly the kind of helper somebody
   * re-adds for consistency.
   */
  it('writes every Persian value exactly as it arrived, copying NOTHING', async () => {
    await updateProjectAction(7, VALID);
    const [, payload] = updateProject.mock.calls[0] as [number, Record<string, string>];

    // `blurbFa` and `descriptionFa` are empty in VALID and stay empty. They are OPTIONAL
    // fields, so an empty one is a legitimate save — it is the REQUIRED pairs the schema
    // refuses, before the action ever reaches this mapper.
    expect(payload.blurbFa).toBe('');
    expect(payload.descriptionFa).toBe('');
    expect(payload.titleFa).toBe(VALID.titleFa);
  });

  it('REFUSES an empty Persian title rather than filling it in', async () => {
    // The consequence stated in AGENTS.md, at the boundary that enforces it: an action is a
    // public endpoint, so the refusal has to live here and not only in the form.
    const result = await updateProjectAction(7, { ...VALID, titleFa: '' });

    expect(result).toEqual({
      ok: false,
      status: 422,
      body: expect.objectContaining({ titleFa: expect.any(Array) }),
    });
    expect(updateProject).not.toHaveBeenCalled();
  });

  it('treats a whitespace-only Persian title as empty, and stores nothing trimmed', async () => {
    // `.refine` on a trimmed COPY, never `.trim()` on the value — several stored Persian
    // values carry meaningful zero-width non-joiners. See `schemas/shared.ts`.
    expect((await updateProjectAction(7, { ...VALID, titleFa: '   ' })).ok).toBe(false);

    const padded = ' خانه\u200cها ';
    await updateProjectAction(7, { ...VALID, titleFa: padded });
    const [, payload] = updateProject.mock.calls[0] as [number, Record<string, string>];
    expect(payload.titleFa).toBe(padded);
  });

  it('PURGES THE OLD SLUG TOO when the slug changes', async () => {
    getProjectRowById.mockResolvedValue(row({ slug: 'old-name' }));
    updateProject.mockResolvedValue(row({ slug: 'new-name' }));

    const result = await updateProjectAction(7, { ...VALID, slug: 'new-name' });

    expect(result).toEqual({ ok: true, data: { slug: 'new-name' } });
    expect(updateTag).toHaveBeenCalledWith(CACHE_TAGS.projects);
    expect(updateTag).toHaveBeenCalledWith(projectTag('new-name'));
    // Without this the detail page stays cached forever under a URL that no longer resolves.
    expect(updateTag).toHaveBeenCalledWith(projectTag('old-name'));
    expect(updateTag).toHaveBeenCalledTimes(3);
  });

  it('answers 404 when the row was deleted between loading the form and saving it', async () => {
    getProjectRowById.mockResolvedValue(null);

    const result = await updateProjectAction(7, VALID);

    expect(result).toEqual({ ok: false, status: 404 });
    expect(updateProject).not.toHaveBeenCalled();
    // Nothing changed, so nothing is purged — a purge on a failed write throws away a valid
    // cache and makes every reader pay for a refetch that changes nothing.
    expect(updateTag).not.toHaveBeenCalled();
  });

  it('RETURNS a failure when the write throws, instead of throwing', async () => {
    // A throw would be sanitized crossing the RPC boundary and the form would lose the
    // status it branches on.
    updateProject.mockRejectedValue(new Error('database is locked'));

    const result = await updateProjectAction(7, VALID);

    expect(result.ok).toBe(false);
    if (result.ok) throw new Error('unreachable');
    expect(result.status).toBe(0);
    expect(updateTag).not.toHaveBeenCalled();
  });

  it('uses updateTag, never the deprecated single-argument revalidateTag', async () => {
    await updateProjectAction(7, VALID);
    // `revalidateTag` serves stale while it refreshes, which to an editor is indistinguishable
    // from a save that did not work. Its single-argument form also still compiles on 16,
    // which is exactly why it survives review.
    expect(revalidateTagSpy).not.toHaveBeenCalled();
  });
});

describe('createProjectAction', () => {
  it('creates the row and purges the collection and the new instance tag', async () => {
    createProject.mockResolvedValue(row({ slug: 'new-house' }));

    const result = await createProjectAction({ ...VALID, slug: 'new-house' });

    expect(result).toEqual({ ok: true, data: { slug: 'new-house' } });
    expect(updateTag).toHaveBeenCalledWith(CACHE_TAGS.projects);
    expect(updateTag).toHaveBeenCalledWith(projectTag('new-house'));
  });

  it('never sends sortOrder — position is the reorder control’s, not the form’s', async () => {
    await createProjectAction(VALID);
    const [payload] = createProject.mock.calls[0] as [Record<string, unknown>];
    expect(payload).not.toHaveProperty('sortOrder');
  });
});

describe('deleteProjectAction', () => {
  it('deletes and purges the instance tag it read BEFORE the delete', async () => {
    getProjectRowById.mockResolvedValue(row({ slug: 'doomed' }));

    const result = await deleteProjectAction(7);

    expect(result).toEqual({ ok: true, data: undefined });
    expect(deleteProject).toHaveBeenCalledWith(7);
    expect(updateTag).toHaveBeenCalledWith(CACHE_TAGS.projects);
    // Read before the delete, because afterwards there is no row to read the slug from —
    // and an unpurged instance tag leaves the public page serving a project that is gone.
    expect(updateTag).toHaveBeenCalledWith(projectTag('doomed'));
  });

  it('answers 404 for an id that is already gone, and purges nothing', async () => {
    getProjectRowById.mockResolvedValue(null);

    const result = await deleteProjectAction(7);

    expect(result).toEqual({ ok: false, status: 404 });
    expect(deleteProject).not.toHaveBeenCalled();
    expect(updateTag).not.toHaveBeenCalled();
  });

  it('rejects a non-positive id without touching the database', async () => {
    const result = await deleteProjectAction(0);

    expect(result.ok).toBe(false);
    if (result.ok) throw new Error('unreachable');
    expect(result.status).toBe(422);
    expect(deleteProject).not.toHaveBeenCalled();
  });
});

describe('moveProjectAction', () => {
  it('purges EVERY row the move renumbered, not just the one that was dragged', async () => {
    // A drag past two rows rewrites `sortOrder` on all three. A cached read of any of them
    // is now describing a row that changed, and missing one is a page that stays wrong.
    moveProject.mockResolvedValue({
      moved: row({ slug: 'a' }),
      changed: [row({ slug: 'a' }), row({ slug: 'b' }), row({ slug: 'c' })],
    });

    const result = await moveProjectAction({ id: 7, afterId: 4 });

    expect(result).toEqual({ ok: true, data: undefined });
    expect(moveProject).toHaveBeenCalledWith(7, 4);
    expect(updateTag).toHaveBeenCalledWith(projectTag('a'));
    expect(updateTag).toHaveBeenCalledWith(projectTag('b'));
    expect(updateTag).toHaveBeenCalledWith(projectTag('c'));
    expect(updateTag).toHaveBeenCalledWith(CACHE_TAGS.projects);
  });

  it('passes null through as "first", rather than dropping the key', async () => {
    moveProject.mockResolvedValue({ moved: row({ slug: 'a' }), changed: [row({ slug: 'a' })] });

    await moveProjectAction({ id: 7, afterId: null });

    expect(moveProject).toHaveBeenCalledWith(7, null);
  });

  it('succeeds without purging when nothing moved', async () => {
    // An unknown id, an ANCHOR DELETED IN ANOTHER TAB, or a drop back where the row already
    // was. All three are stale requests rather than failures: the client refreshes on this
    // success and sees the order the database actually holds.
    moveProject.mockResolvedValue(null);

    const result = await moveProjectAction({ id: 7, afterId: 999 });

    expect(result).toEqual({ ok: true, data: undefined });
    expect(updateTag).not.toHaveBeenCalled();
  });

  it('refuses a payload carrying the whole ordering, or the old direction', async () => {
    // `strictObject`: the point of the wire shape is that the SERVER computes the positions,
    // so an extra key is refused rather than ignored.
    const posted = await moveProjectAction({ id: 7, afterId: null, order: [3, 7, 1] });
    const legacy = await moveProjectAction({ id: 7, direction: 'up' });

    expect(posted.ok).toBe(false);
    expect(legacy.ok).toBe(false);
    expect(moveProject).not.toHaveBeenCalled();
  });

  it('refuses a missing afterId rather than treating it as "first"', async () => {
    const result = await moveProjectAction({ id: 7 });

    expect(result.ok).toBe(false);
    if (result.ok) throw new Error('unreachable');
    expect(result.status).toBe(422);
    expect(moveProject).not.toHaveBeenCalled();
  });
});
