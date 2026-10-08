// @vitest-environment node
/**
 * The filter-axis write actions (prompt 24), tested at the trust boundary — the things
 * `taxonomy-actions.test.ts` asserts for terms, for the same reasons:
 *
 *  1. An unauthorized call touches NOTHING (a 401, and no service call).
 *  2. Validation answers 422 with field-keyed errors: a key of the wrong shape, a reserved
 *     key, an unknown kind. `strictObject` REFUSES `key` and `kind` on an update — both are
 *     immutable (D2), and a refusal is what makes that enforced rather than unimplemented.
 *  3. A duplicate key is a 409 NAMED ON `key`; an axis a record carries a value on is a 409
 *     WITH THE COUNT, and is not deleted.
 *  4. THE TWO-TAG PURGE: `taxonomy-terms` AND the subject's collection tag, the subject read
 *     from the ROW the write returned — and nothing at all on a failure.
 *
 * The service is mocked, so this is the action's own logic and nothing below it.
 */
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { CACHE_TAGS } from '@/common/services/cache-tags';
import type { FilterAxisRow } from '@/common/schemas/filter-axis';

const updateTag = vi.fn();

const createFilterAxis = vi.fn();
const updateFilterAxis = vi.fn();
const setFilterAxisVisible = vi.fn();
const deleteFilterAxis = vi.fn();
const moveFilterAxis = vi.fn();

const readSession = vi.fn();

vi.mock('next/cache', () => ({
  updateTag: (...args: unknown[]) => updateTag(...args),
  revalidateTag: vi.fn(),
}));

vi.mock('@/common/services/filter-axis-service', () => ({
  createFilterAxis: (...args: unknown[]) => createFilterAxis(...args),
  updateFilterAxis: (...args: unknown[]) => updateFilterAxis(...args),
  setFilterAxisVisible: (...args: unknown[]) => setFilterAxisVisible(...args),
  deleteFilterAxis: (...args: unknown[]) => deleteFilterAxis(...args),
  moveFilterAxis: (...args: unknown[]) => moveFilterAxis(...args),
  // The real narrowing, not a stub: which subject a row belongs to decides the purge.
  subjectOf: (axis: { subject: string }) =>
    ['project', 'design', 'media'].includes(axis.subject) ? axis.subject : null,
}));

vi.mock('@/common/services/session', () => ({ readSession: () => readSession() }));

const {
  createFilterAxisAction,
  deleteFilterAxisAction,
  moveFilterAxisAction,
  setFilterAxisVisibilityAction,
  updateFilterAxisAction,
} = await import('../actions/filter-axis-actions');

const axis = (overrides: Partial<FilterAxisRow> = {}): FilterAxisRow => ({
  id: 9,
  subject: 'project',
  key: 'region',
  labelEn: 'Region',
  labelFa: 'منطقه',
  kind: 'single',
  required: false,
  sortOrder: 4,
  visible: true,
  createdAt: new Date('2026-09-25'),
  updatedAt: new Date('2026-09-25'),
  ...overrides,
});

const CREATE = {
  subject: 'project',
  key: 'region',
  labelEn: 'Region',
  labelFa: 'منطقه',
  kind: 'single',
  required: false,
};

const purged = () => updateTag.mock.calls.map(([tag]) => tag as string).sort();
const everyWrite = () => [
  createFilterAxis,
  updateFilterAxis,
  setFilterAxisVisible,
  deleteFilterAxis,
  moveFilterAxis,
];

beforeEach(() => {
  vi.clearAllMocks();
  readSession.mockResolvedValue({ status: 'valid', session: { sub: 'admin', iat: 0, exp: 0 } });
  createFilterAxis.mockResolvedValue({ status: 'created', axis: axis() });
  updateFilterAxis.mockResolvedValue(axis());
  setFilterAxisVisible.mockResolvedValue(axis({ visible: false }));
  deleteFilterAxis.mockResolvedValue({ status: 'deleted', axis: axis() });
  moveFilterAxis.mockResolvedValue({ moved: axis(), subject: 'project' });
});

describe('authorization', () => {
  it('refuses every write with 401 when the session is not valid, and touches nothing', async () => {
    readSession.mockResolvedValue({ status: 'anonymous' });

    const results = await Promise.all([
      createFilterAxisAction(CREATE),
      updateFilterAxisAction({ id: 9, labelEn: 'Area', labelFa: 'ناحیه', required: false }),
      setFilterAxisVisibilityAction({ id: 9, visible: false }),
      deleteFilterAxisAction(9),
      moveFilterAxisAction({ id: 9, afterId: null }),
    ]);

    for (const result of results) expect(result).toEqual({ ok: false, status: 401 });
    for (const write of everyWrite()) expect(write).not.toHaveBeenCalled();
    expect(updateTag).not.toHaveBeenCalled();
  });
});

describe('create', () => {
  it('adds the axis and purges BOTH the taxonomy tag and the subject’s collection tag', async () => {
    const result = await createFilterAxisAction(CREATE);

    expect(result).toEqual({ ok: true, data: { id: 9 } });
    expect(createFilterAxis).toHaveBeenCalledWith(CREATE);
    expect(purged()).toEqual([CACHE_TAGS.projects, CACHE_TAGS.taxonomy].sort());
  });

  it('purges the subject the ROW belongs to — design here, not projects', async () => {
    createFilterAxis.mockResolvedValue({ status: 'created', axis: axis({ subject: 'design' }) });
    await createFilterAxisAction({ ...CREATE, subject: 'design' });
    expect(purged()).toEqual([CACHE_TAGS.designWorks, CACHE_TAGS.taxonomy].sort());
  });

  it('answers 422 on `key` for a key of the wrong shape, and writes nothing', async () => {
    for (const key of ['Region', 'region type', '1st', '-region', 'منطقه', '']) {
      const result = await createFilterAxisAction({ ...CREATE, key });
      expect(result).toMatchObject({ ok: false, status: 422, body: { key: expect.any(Array) } });
    }
    expect(createFilterAxis).not.toHaveBeenCalled();
  });

  it('answers 422 on a key the list itself uses — `sort`, `q`, `title`…', async () => {
    for (const key of ['sort', 'q', 'dir', 'title', 'slug', 'order', 'actions', 'project']) {
      const result = await createFilterAxisAction({ ...CREATE, key });
      expect(result).toMatchObject({ ok: false, status: 422, body: { key: expect.any(Array) } });
    }
    expect(createFilterAxis).not.toHaveBeenCalled();
  });

  it('answers 422 on an unknown kind, a missing label and a smuggled `visible`', async () => {
    expect(await createFilterAxisAction({ ...CREATE, kind: 'range' })).toMatchObject({
      status: 422,
    });
    expect(await createFilterAxisAction({ ...CREATE, labelFa: '' })).toMatchObject({
      status: 422,
    });
    expect(await createFilterAxisAction({ ...CREATE, visible: false })).toMatchObject({
      status: 422,
    });
    expect(createFilterAxis).not.toHaveBeenCalled();
  });

  it('answers a duplicate key with 409 NAMED ON `key`, and purges nothing', async () => {
    createFilterAxis.mockResolvedValue({ status: 'duplicate', axis: axis() });

    const result = await createFilterAxisAction(CREATE);

    expect(result).toMatchObject({ ok: false, status: 409, body: { key: expect.any(Array) } });
    expect(updateTag).not.toHaveBeenCalled();
  });
});

describe('update', () => {
  it('changes the labels and `required`, and purges the pair', async () => {
    const result = await updateFilterAxisAction({
      id: 9,
      labelEn: 'Area',
      labelFa: 'ناحیه',
      required: true,
    });

    expect(result).toEqual({ ok: true, data: undefined });
    expect(updateFilterAxis).toHaveBeenCalledWith(9, {
      labelEn: 'Area',
      labelFa: 'ناحیه',
      required: true,
    });
    expect(purged()).toEqual([CACHE_TAGS.projects, CACHE_TAGS.taxonomy].sort());
  });

  it('REFUSES a `key` or a `kind` — both are immutable (D2), not merely ignored', async () => {
    const base = { id: 9, labelEn: 'Region', labelFa: 'منطقه', required: false };
    for (const extra of [{ key: 'area' }, { kind: 'multi' }, { subject: 'media' }]) {
      const result = await updateFilterAxisAction({ ...base, ...extra });
      expect(result).toMatchObject({ ok: false, status: 422 });
    }
    expect(updateFilterAxis).not.toHaveBeenCalled();
    expect(updateTag).not.toHaveBeenCalled();
  });

  it('answers 404 when the axis was deleted from another tab', async () => {
    updateFilterAxis.mockResolvedValue(null);
    const result = await updateFilterAxisAction({
      id: 9,
      labelEn: 'Region',
      labelFa: 'منطقه',
      required: false,
    });
    expect(result).toEqual({ ok: false, status: 404 });
    expect(updateTag).not.toHaveBeenCalled();
  });
});

describe('visibility', () => {
  it('toggles and purges the pair', async () => {
    const result = await setFilterAxisVisibilityAction({ id: 9, visible: false });
    expect(result).toEqual({ ok: true, data: undefined });
    expect(setFilterAxisVisible).toHaveBeenCalledWith(9, false);
    expect(purged()).toEqual([CACHE_TAGS.projects, CACHE_TAGS.taxonomy].sort());
  });
});

describe('delete', () => {
  it('REFUSES an axis in use with 409 AND THE COUNT, and purges nothing', async () => {
    deleteFilterAxis.mockResolvedValue({ status: 'in-use', count: 3 });

    const result = await deleteFilterAxisAction(9);

    expect(result).toEqual({ ok: false, status: 409, body: { count: 3 } });
    expect(updateTag).not.toHaveBeenCalled();
  });

  it('deletes an unused axis and purges the subject of the row it deleted', async () => {
    deleteFilterAxis.mockResolvedValue({ status: 'deleted', axis: axis({ subject: 'media' }) });

    const result = await deleteFilterAxisAction(9);

    expect(result).toEqual({ ok: true, data: undefined });
    expect(purged()).toEqual([CACHE_TAGS.media, CACHE_TAGS.taxonomy].sort());
  });

  it('answers 404 for an id that is already gone, and 422 for one that is no id', async () => {
    deleteFilterAxis.mockResolvedValue({ status: 'missing' });
    expect(await deleteFilterAxisAction(9)).toEqual({ ok: false, status: 404 });
    expect(await deleteFilterAxisAction(-1)).toMatchObject({ ok: false, status: 422 });
    expect(updateTag).not.toHaveBeenCalled();
  });
});

describe('move', () => {
  it('moves and purges the pair', async () => {
    const result = await moveFilterAxisAction({ id: 9, afterId: 2 });
    expect(result).toEqual({ ok: true, data: undefined });
    expect(moveFilterAxis).toHaveBeenCalledWith(9, 2);
    expect(purged()).toEqual([CACHE_TAGS.projects, CACHE_TAGS.taxonomy].sort());
  });

  it('succeeds without purging when nothing moved', async () => {
    moveFilterAxis.mockResolvedValue(null);
    expect(await moveFilterAxisAction({ id: 9, afterId: null })).toEqual({
      ok: true,
      data: undefined,
    });
    expect(updateTag).not.toHaveBeenCalled();
  });
});
