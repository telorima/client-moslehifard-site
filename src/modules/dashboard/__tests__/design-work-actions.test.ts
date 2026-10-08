// @vitest-environment node
/**
 * The design-work write actions. Same shape and same concerns as `project-actions.test.ts`
 * — an unauthorized call must touch nothing, and the exact cache tags must be purged from
 * the shared vocabulary, never as literals. See that file for the fuller narration; this
 * one asserts the same properties without repeating every case project's suite covers.
 */
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { CACHE_TAGS, designWorkTag } from '@/common/services/cache-tags';
import type { DesignWorkRow } from '@/common/schemas/design-work';
import { DESIGN_SECTION_KEYS } from '@/common/schemas/detail-layout';

const updateTag = vi.fn();
const revalidateTagSpy = vi.fn();

const createDesignWork = vi.fn();
const updateDesignWork = vi.fn();
const deleteDesignWork = vi.fn();
const moveDesignWork = vi.fn();
const getDesignWorkRowById = vi.fn();

const readSession = vi.fn();
const filterIssues = vi.fn();
const unknownFactLabelErrors = vi.fn();

vi.mock('next/cache', () => ({
  updateTag: (...args: unknown[]) => updateTag(...args),
  revalidateTag: (...args: unknown[]) => revalidateTagSpy(...args),
}));

vi.mock('@/common/services/design-work-service', () => ({
  createDesignWork: (...args: unknown[]) => createDesignWork(...args),
  updateDesignWork: (...args: unknown[]) => updateDesignWork(...args),
  deleteDesignWork: (...args: unknown[]) => deleteDesignWork(...args),
  moveDesignWork: (...args: unknown[]) => moveDesignWork(...args),
  getDesignWorkRowById: (...args: unknown[]) => getDesignWorkRowById(...args),
}));

vi.mock('@/common/services/session', () => ({
  readSession: () => readSession(),
}));

/**
 * The taxonomy service is mocked like every other service here: this file tests the ACTION's
 * own logic, and reaching the real one would open a database connection. `filterIssues`
 * (prompt 24) resolving to `[]` is "every key is an axis and every value a term".
 */
vi.mock('@/common/services/taxonomy-service', () => ({
  filterIssues: (...args: unknown[]) => filterIssues(...args),
}));

/** The fact-label lookup (prompt 21), mocked for the same reason: it reads a table. */
vi.mock('@/common/services/fact-label-service', () => ({
  unknownFactLabelErrors: (...args: unknown[]) => unknownFactLabelErrors(...args),
}));

const {
  createDesignWorkAction,
  deleteDesignWorkAction,
  moveDesignWorkAction,
  updateDesignWorkAction,
} = await import('../actions/design-work-actions');

/** The axis values, one `filters` object since prompt 24. */
const FILTERS = { category: ['Branding'], status: ['Completed'], year: ['2021'] };

/** An axis as `filterIssues` returns it on an issue. */
const axis = (subject: string, key: string, kind: 'single' | 'multi' | 'year') => ({
  id: 1,
  subject,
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

const VALID = {
  slug: 'kavan-identity',
  filters: FILTERS,
  titleEn: 'Kavan Identity',
  // REQUIRED IN BOTH LANGUAGES since prompt 14, so a valid payload carries both halves.
  titleFa: 'هویت کاوان',
  blurbEn: '',
  blurbFa: '',
  descriptionEn: '',
  descriptionFa: '',
  // No photograph — the state of every seeded record, and since prompt 14 the state that
  // renders an empty frame rather than a drawing. `strictObject` requires the keys present.
  coverImage: '',
  coverAltEn: '',
  coverAltFa: '',
  gallery: [],
  credits: [],
  // No PDF (prompt 27) — the state of every existing work.
  pdfFile: '',
  // The vertical page in the default order (prompt 28) — the state of every existing work.
  layout: 'vertical',
  sectionOrder: [...DESIGN_SECTION_KEYS],
  showCover: true,
};

const row = (overrides: Partial<DesignWorkRow> = {}): DesignWorkRow =>
  ({
    id: 3,
    slug: 'kavan-identity',
    filters: FILTERS,
    sortOrder: 0,
    titleEn: 'Kavan Identity',
    titleFa: 'هویت کاوان',
    blurbEn: '',
    blurbFa: '',
    descriptionEn: '',
    descriptionFa: '',
    createdAt: new Date('2024-01-01'),
    updatedAt: new Date('2024-01-01'),
    ...overrides,
  }) as DesignWorkRow;

const signedIn = () =>
  readSession.mockResolvedValue({ status: 'valid', session: { sub: 'admin', iat: 0, exp: 0 } });

beforeEach(() => {
  vi.clearAllMocks();
  // Every value is a declared term unless a test says otherwise.
  filterIssues.mockResolvedValue([]);
  unknownFactLabelErrors.mockResolvedValue({});
  signedIn();
  createDesignWork.mockResolvedValue(row());
  updateDesignWork.mockResolvedValue(row());
  deleteDesignWork.mockResolvedValue(true);
  moveDesignWork.mockResolvedValue(null);
  getDesignWorkRowById.mockResolvedValue(row());
});

describe('authorization', () => {
  it('refuses every write with 401 when the session is not valid, and touches nothing', async () => {
    readSession.mockResolvedValue({ status: 'anonymous' });

    const results = await Promise.all([
      createDesignWorkAction(VALID),
      updateDesignWorkAction(3, VALID),
      deleteDesignWorkAction(3),
      moveDesignWorkAction({ id: 3, afterId: null }),
    ]);

    for (const result of results) expect(result).toEqual({ ok: false, status: 401 });
    expect(createDesignWork).not.toHaveBeenCalled();
    expect(updateDesignWork).not.toHaveBeenCalled();
    expect(deleteDesignWork).not.toHaveBeenCalled();
    expect(moveDesignWork).not.toHaveBeenCalled();
    expect(updateTag).not.toHaveBeenCalled();
  });
});

describe('validation', () => {
  it('answers 422 with field-keyed errors and writes nothing', async () => {
    const result = await createDesignWorkAction({ ...VALID, slug: 'Not A Slug' });

    expect(result.ok).toBe(false);
    if (result.ok) throw new Error('unreachable');
    expect(result.status).toBe(422);
    expect(result.body).toHaveProperty('slug');
    expect(createDesignWork).not.toHaveBeenCalled();
    expect(updateTag).not.toHaveBeenCalled();
  });

  it('rejects an unknown key — strictObject refuses a crafted sortOrder', async () => {
    const result = await createDesignWorkAction({ ...VALID, sortOrder: -999 });
    expect(result.ok).toBe(false);
    expect(createDesignWork).not.toHaveBeenCalled();
  });

  it('rejects a category with no term, 422 on its select, and writes nothing', async () => {
    // A table lookup (prompt 9), over every axis of the record since prompt 24.
    filterIssues.mockResolvedValue([
      {
        axis: axis('design', 'category', 'single'),
        key: 'category',
        message: '“Ceramics” is not a “Category” term.',
      },
    ]);

    const result = await createDesignWorkAction({
      ...VALID,
      filters: { ...FILTERS, category: ['Ceramics'] },
    });

    if (result.ok) throw new Error('unreachable');
    expect(result.status).toBe(422);
    expect(result.body).toHaveProperty(['filters.category.0']);
    expect(createDesignWork).not.toHaveBeenCalled();
    expect(updateTag).not.toHaveBeenCalled();
  });

  it('asks about the whole filters object, for this subject', async () => {
    await createDesignWorkAction(VALID);
    expect(filterIssues).toHaveBeenCalledWith('design', FILTERS);
  });

  it('REFUSES the retired fields — client, scope, materials, team, facts, category, year', async () => {
    for (const retired of [
      { category: 'Branding' },
      { year: '2021' },
      { clientEn: '' },
      { scopeFa: '' },
      { materialsEn: '' },
      { teamEn: [] },
      { factsFa: [] },
    ]) {
      const result = await createDesignWorkAction({ ...VALID, ...retired });
      expect(result.ok).toBe(false);
    }
    expect(createDesignWork).not.toHaveBeenCalled();
  });
});

describe('the write path', () => {
  /**
   * ~~fills an empty Persian title / duplicates an empty Persian list~~ REVERSED IN PROMPT
   * 14. Both cases assert the reversal rather than being deleted — see
   * `project-actions.test.ts` for why a removed behaviour keeps its test.
   */
  it('REFUSES an empty Persian title rather than filling it from the English one', async () => {
    const result = await createDesignWorkAction({ ...VALID, titleFa: '' });

    expect(result).toEqual({
      ok: false,
      status: 422,
      body: expect.objectContaining({ titleFa: expect.any(Array) }),
    });
    expect(createDesignWork).not.toHaveBeenCalled();
  });

  /*
   * ~~REFUSES an English team/facts list beside an empty Persian one~~ — the team is a
   * "Design Team" fact row and the free-text facts are retired since prompt 24, so there is
   * no list left to refuse; the refusal of the retired keys is in "validation" above.
   */
  it('writes the filters and the fact rows through, nothing else', async () => {
    const credits = [{ labelId: 10, valueEn: 'Ada', valueFa: '' }];
    await createDesignWorkAction({ ...VALID, credits });
    const [payload] = createDesignWork.mock.calls[0] as [Record<string, unknown>];

    expect(payload.filters).toEqual(FILTERS);
    // One-sided is allowed since prompt 24 (D1).
    expect(payload.credits).toEqual(credits);
    expect(payload).not.toHaveProperty('teamEn');
  });

  it('creates and purges the collection and the new instance tag', async () => {
    createDesignWork.mockResolvedValue(row({ slug: 'new-object' }));

    const result = await createDesignWorkAction({ ...VALID, slug: 'new-object' });

    expect(result).toEqual({ ok: true, data: { slug: 'new-object' } });
    expect(updateTag).toHaveBeenCalledWith(CACHE_TAGS.designWorks);
    expect(updateTag).toHaveBeenCalledWith(designWorkTag('new-object'));
    expect(revalidateTagSpy).not.toHaveBeenCalled();
  });

  it('purges the OLD slug too when updating renames the record', async () => {
    getDesignWorkRowById.mockResolvedValue(row({ slug: 'old-name' }));
    updateDesignWork.mockResolvedValue(row({ slug: 'new-name' }));

    const result = await updateDesignWorkAction(3, { ...VALID, slug: 'new-name' });

    expect(result).toEqual({ ok: true, data: { slug: 'new-name' } });
    expect(updateTag).toHaveBeenCalledWith(designWorkTag('new-name'));
    expect(updateTag).toHaveBeenCalledWith(designWorkTag('old-name'));
  });

  it('answers 404 on update when the row was deleted from another tab', async () => {
    getDesignWorkRowById.mockResolvedValue(null);

    const result = await updateDesignWorkAction(3, VALID);

    expect(result).toEqual({ ok: false, status: 404 });
    expect(updateTag).not.toHaveBeenCalled();
  });

  it('deletes and purges the instance tag read BEFORE the delete', async () => {
    getDesignWorkRowById.mockResolvedValue(row({ slug: 'doomed' }));

    const result = await deleteDesignWorkAction(3);

    expect(result).toEqual({ ok: true, data: undefined });
    expect(updateTag).toHaveBeenCalledWith(designWorkTag('doomed'));
  });

  it('purges every row a move renumbered', async () => {
    moveDesignWork.mockResolvedValue({
      moved: row({ slug: 'a' }),
      changed: [row({ slug: 'a' }), row({ slug: 'b' })],
    });

    await moveDesignWorkAction({ id: 3, afterId: 9 });

    expect(moveDesignWork).toHaveBeenCalledWith(3, 9);
    expect(updateTag).toHaveBeenCalledWith(designWorkTag('a'));
    expect(updateTag).toHaveBeenCalledWith(designWorkTag('b'));
  });
});

/**
 * THE PDF (prompt 27). The form sends the stored path as a string, `''` for none; the action
 * refuses anything that is not a path `/api/uploads/pdf` generated, writes a valid one through
 * as it is, and writes `''` as NULL so the column's "no PDF" is NULL rather than an empty path.
 */
describe('the PDF', () => {
  const PDF = '2026/09/0123456789abcdef0123456789abcdef.pdf';

  it.each([
    ['a traversal', '../../etc/passwd'],
    ['an image path', '2026/09/0123456789abcdef0123456789abcdef.jpg'],
    ['a video path', '2026/09/0123456789abcdef0123456789abcdef.mp4'],
    ['a filename', 'presentation.pdf'],
    ['a half-written upload', `${PDF}.part`],
  ])('refuses %s with a 422 on `pdfFile`, and writes nothing', async (_label, pdfFile) => {
    const result = await updateDesignWorkAction(3, { ...VALID, pdfFile });

    if (result.ok) throw new Error('unreachable');
    expect(result.status).toBe(422);
    expect(result.body).toHaveProperty('pdfFile');
    expect(updateDesignWork).not.toHaveBeenCalled();
    expect(updateTag).not.toHaveBeenCalled();
  });

  it('writes a stored PDF path through unchanged, and purges the work', async () => {
    const result = await updateDesignWorkAction(3, { ...VALID, pdfFile: PDF });

    expect(result).toEqual({ ok: true, data: { slug: 'kavan-identity' } });
    const [, payload] = updateDesignWork.mock.calls[0] as [number, Record<string, unknown>];
    expect(payload.pdfFile).toBe(PDF);
    expect(updateTag).toHaveBeenCalledWith(designWorkTag('kavan-identity'));
  });

  it('reads the stored path back into the form, and NULL as the empty field', async () => {
    // The other half of the round trip: what the edit screen shows after a reload.
    const { toDesignWorkFormValues } = await import('../schemas/design-work-form');
    // `row()` is the actions' minimal fixture; the form mapper reads every column.
    const stored = (pdfFile: string | null) =>
      row({
        coverImage: null,
        coverAltEn: '',
        coverAltFa: '',
        galleryEn: [],
        galleryFa: [],
        credits: [],
        pdfFile,
      });
    expect(toDesignWorkFormValues(stored(PDF)).pdfFile).toBe(PDF);
    expect(toDesignWorkFormValues(stored(null)).pdfFile).toBe('');
  });

  it("writes '' as NULL — removing the PDF clears the column", async () => {
    await updateDesignWorkAction(3, { ...VALID, pdfFile: '' });
    const [, payload] = updateDesignWork.mock.calls[0] as [number, Record<string, unknown>];
    expect(payload.pdfFile).toBeNull();
  });

  it('refuses a submission with no `pdfFile` key at all — strictObject, not a silent default', async () => {
    const { pdfFile, ...withoutPdf } = VALID;
    void pdfFile;
    const result = await createDesignWorkAction(withoutPdf);
    expect(result.ok).toBe(false);
    expect(createDesignWork).not.toHaveBeenCalled();
  });
});

/**
 * THE LAYOUT (prompt 28). The form always sends the full order; the action refuses anything
 * that is not a permutation of the design keys, writes the DEFAULT order as NULL (so an
 * untouched work follows the default), and a custom order as the array.
 */
describe('the layout', () => {
  it('writes the default order as NULL, and the layout through', async () => {
    await updateDesignWorkAction(3, { ...VALID, layout: 'split' });
    const [, payload] = updateDesignWork.mock.calls[0] as [number, Record<string, unknown>];
    expect(payload.layout).toBe('split');
    expect(payload.sectionOrder).toBeNull();
  });

  it('writes a custom order as the array', async () => {
    const sectionOrder = ['pdf', 'facts', 'description', 'photos', 'gallery'];
    await updateDesignWorkAction(3, { ...VALID, sectionOrder });
    const [, payload] = updateDesignWork.mock.calls[0] as [number, Record<string, unknown>];
    expect(payload.sectionOrder).toEqual(sectionOrder);
  });

  it.each([
    ['a missing section', ['pdf', 'facts', 'description', 'photos']],
    ['a repeated section', ['pdf', 'pdf', 'facts', 'description', 'photos']],
    ['an unknown section', ['pdf', 'facts', 'description', 'photos', 'videos']],
    ['an empty order', []],
  ])(
    'refuses %s with a 422 on `sectionOrder`, and writes nothing',
    async (_label, sectionOrder) => {
      const result = await updateDesignWorkAction(3, { ...VALID, sectionOrder });
      if (result.ok) throw new Error('unreachable');
      expect(result.status).toBe(422);
      expect(result.body).toHaveProperty('sectionOrder');
      expect(updateDesignWork).not.toHaveBeenCalled();
    },
  );

  it('refuses a layout that is not vertical or split', async () => {
    const result = await updateDesignWorkAction(3, { ...VALID, layout: 'grid' });
    if (result.ok) throw new Error('unreachable');
    expect(result.body).toHaveProperty('layout');
    expect(updateDesignWork).not.toHaveBeenCalled();
  });

  it('refuses a submission without the layout keys — strictObject, not a silent default', async () => {
    const { layout, sectionOrder, ...without } = VALID;
    void layout;
    void sectionOrder;
    const result = await createDesignWorkAction(without);
    expect(result.ok).toBe(false);
    expect(createDesignWork).not.toHaveBeenCalled();
  });
});

/** THE COVER SWITCH (prompt 31): a required boolean, written through as it is. */
describe('the cover switch', () => {
  it('writes showCover through, off and on', async () => {
    await updateDesignWorkAction(3, { ...VALID, showCover: false });
    const [, off] = updateDesignWork.mock.calls[0] as [number, Record<string, unknown>];
    expect(off.showCover).toBe(false);

    await updateDesignWorkAction(3, VALID);
    const [, on] = updateDesignWork.mock.calls[1] as [number, Record<string, unknown>];
    expect(on.showCover).toBe(true);
  });

  it('refuses a missing or non-boolean showCover with a 422, and writes nothing', async () => {
    const { showCover, ...without } = VALID;
    void showCover;
    const missing = await createDesignWorkAction(without);
    expect(missing.ok).toBe(false);

    const result = await updateDesignWorkAction(3, { ...VALID, showCover: 'yes' });
    if (result.ok) throw new Error('unreachable');
    expect(result.status).toBe(422);
    expect(result.body).toHaveProperty('showCover');
    expect(createDesignWork).not.toHaveBeenCalled();
    expect(updateDesignWork).not.toHaveBeenCalled();
  });
});
