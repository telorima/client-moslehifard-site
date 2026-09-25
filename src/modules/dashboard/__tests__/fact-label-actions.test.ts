// @vitest-environment node
/**
 * The fact-label write actions (prompt 21), tested at the trust boundary — the four things
 * `taxonomy-actions.test.ts` asserts for terms, for the same reasons:
 *
 *  1. An unauthorized call touches NOTHING.
 *  2. Validation answers 422 with field-keyed errors, and `strictObject` refuses a key it
 *     does not know.
 *  3. A duplicate text is a 409 NAMED ON THE FIELD, and an in-use delete is a 409 WITH THE
 *     COUNT — the editor binds the first and prints the second.
 *  4. THE PURGE SET: `fact-labels` plus all three collection tags, compared against the
 *     `cache-tags` vocabulary rather than literals — and nothing at all on a failure.
 *
 * The service is mocked, so this is the action's own logic and nothing below it.
 */
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { CACHE_TAGS } from '@/common/services/cache-tags';
import type { FactLabelRow } from '@/common/schemas/fact-label';

const updateTag = vi.fn();
const revalidateTagSpy = vi.fn();

const createFactLabel = vi.fn();
const updateFactLabel = vi.fn();
const setFactLabelVisible = vi.fn();
const deleteFactLabel = vi.fn();
const moveFactLabel = vi.fn();

const readSession = vi.fn();

vi.mock('next/cache', () => ({
  updateTag: (...args: unknown[]) => updateTag(...args),
  revalidateTag: (...args: unknown[]) => revalidateTagSpy(...args),
}));

vi.mock('@/common/services/fact-label-service', () => ({
  createFactLabel: (...args: unknown[]) => createFactLabel(...args),
  updateFactLabel: (...args: unknown[]) => updateFactLabel(...args),
  setFactLabelVisible: (...args: unknown[]) => setFactLabelVisible(...args),
  deleteFactLabel: (...args: unknown[]) => deleteFactLabel(...args),
  moveFactLabel: (...args: unknown[]) => moveFactLabel(...args),
}));

vi.mock('@/common/services/session', () => ({ readSession: () => readSession() }));

const {
  createFactLabelAction,
  deleteFactLabelAction,
  moveFactLabelAction,
  setFactLabelVisibilityAction,
  updateFactLabelAction,
} = await import('../actions/fact-label-actions');

const label = (overrides: Partial<FactLabelRow> = {}): FactLabelRow => ({
  id: 1,
  labelEn: 'Lead Architect',
  labelFa: 'معمار ارشد',
  sortOrder: 0,
  visible: true,
  createdAt: new Date('2026-09-24'),
  updatedAt: new Date('2026-09-24'),
  ...overrides,
});

const EVERY_TAG = [
  CACHE_TAGS.factLabels,
  CACHE_TAGS.projects,
  CACHE_TAGS.designWorks,
  CACHE_TAGS.media,
].sort();

const purged = () => updateTag.mock.calls.map(([tag]) => tag as string).sort();

beforeEach(() => {
  vi.clearAllMocks();
  readSession.mockResolvedValue({ status: 'valid', session: { sub: 'admin', iat: 0, exp: 0 } });
  createFactLabel.mockResolvedValue({ status: 'created', label: label({ id: 5 }) });
  updateFactLabel.mockResolvedValue({ status: 'updated', label: label() });
  setFactLabelVisible.mockResolvedValue(label({ visible: false }));
  deleteFactLabel.mockResolvedValue({ status: 'deleted' });
  moveFactLabel.mockResolvedValue({ moved: label() });
});

describe('authorization', () => {
  it('refuses every write with 401 when the session is not valid, and touches nothing', async () => {
    for (const status of ['anonymous', 'expired', 'invalid'] as const) {
      readSession.mockResolvedValue({ status });

      const results = await Promise.all([
        createFactLabelAction({ labelEn: 'Photographer', labelFa: 'عکاس' }),
        updateFactLabelAction({ id: 1, labelEn: 'A', labelFa: 'ب' }),
        setFactLabelVisibilityAction({ id: 1, visible: false }),
        deleteFactLabelAction(1),
        moveFactLabelAction({ id: 1, afterId: null }),
      ]);

      for (const result of results) expect(result).toEqual({ ok: false, status: 401 });
    }
    for (const write of [
      createFactLabel,
      updateFactLabel,
      setFactLabelVisible,
      deleteFactLabel,
      moveFactLabel,
    ]) {
      expect(write).not.toHaveBeenCalled();
    }
    expect(updateTag).not.toHaveBeenCalled();
  });
});

describe('validation', () => {
  it('requires BOTH labels, 422 on the empty one, and writes nothing', async () => {
    const result = await createFactLabelAction({ labelEn: 'Photographer', labelFa: '  ' });

    if (result.ok) throw new Error('unreachable');
    expect(result.status).toBe(422);
    expect(result.body).toHaveProperty('labelFa');
    expect(createFactLabel).not.toHaveBeenCalled();
  });

  it('refuses a key it does not know — position and visibility have their own actions', async () => {
    for (const extra of [{ sortOrder: -1 }, { visible: false }]) {
      const result = await createFactLabelAction({ labelEn: 'A', labelFa: 'ب', ...extra });
      expect(result.ok).toBe(false);
    }
    expect(createFactLabel).not.toHaveBeenCalled();
  });

  it('refuses a malformed id on update, delete and reorder', async () => {
    expect((await updateFactLabelAction({ id: 0, labelEn: 'A', labelFa: 'ب' })).ok).toBe(false);
    expect((await deleteFactLabelAction('1')).ok).toBe(false);
    expect((await moveFactLabelAction({ id: 1 })).ok).toBe(false);
    expect(updateFactLabel).not.toHaveBeenCalled();
    expect(deleteFactLabel).not.toHaveBeenCalled();
    expect(moveFactLabel).not.toHaveBeenCalled();
  });
});

describe('a duplicate text', () => {
  it('answers 409 NAMED ON THE FIELD that collided, on create and on rename, purging nothing', async () => {
    createFactLabel.mockResolvedValue({ status: 'duplicate', field: 'labelEn' });
    updateFactLabel.mockResolvedValue({ status: 'duplicate', field: 'labelFa' });

    const created = await createFactLabelAction({ labelEn: 'lead architect', labelFa: 'x' });
    const renamed = await updateFactLabelAction({ id: 2, labelEn: 'X', labelFa: 'معمار ارشد' });

    if (created.ok || renamed.ok) throw new Error('unreachable');
    expect(created.status).toBe(409);
    expect(created.body).toHaveProperty('labelEn');
    expect(renamed.status).toBe(409);
    expect(renamed.body).toHaveProperty('labelFa');
    expect(updateTag).not.toHaveBeenCalled();
  });
});

describe('delete', () => {
  it('is refused with 409 AND THE COUNT while records use the label', async () => {
    deleteFactLabel.mockResolvedValue({ status: 'in-use', count: 3 });

    const result = await deleteFactLabelAction(1);

    expect(result).toEqual({ ok: false, status: 409, body: { count: 3 } });
    expect(updateTag).not.toHaveBeenCalled();
  });

  it('answers 404 for a label already gone', async () => {
    deleteFactLabel.mockResolvedValue({ status: 'missing' });
    expect(await deleteFactLabelAction(1)).toEqual({ ok: false, status: 404 });
    expect(updateTag).not.toHaveBeenCalled();
  });
});

describe('the purge set', () => {
  it('purges fact-labels AND all three collections on create, rename, toggle and delete', async () => {
    const writes = [
      () => createFactLabelAction({ labelEn: 'Photographer', labelFa: 'عکاس' }),
      () => updateFactLabelAction({ id: 1, labelEn: 'Principal', labelFa: 'معمار اصلی' }),
      () => setFactLabelVisibilityAction({ id: 1, visible: false }),
      () => deleteFactLabelAction(1),
    ];
    for (const write of writes) {
      updateTag.mockClear();
      expect((await write()).ok).toBe(true);
      // A label's rows can sit on a detail page of any of the three subjects.
      expect(purged()).toEqual(EVERY_TAG);
    }
    expect(revalidateTagSpy).not.toHaveBeenCalled();
  });

  it('a reorder purges only the label list — no page shows the list order', async () => {
    expect(await moveFactLabelAction({ id: 1, afterId: 4 })).toEqual({ ok: true, data: undefined });
    expect(moveFactLabel).toHaveBeenCalledWith(1, 4);
    expect(purged()).toEqual([CACHE_TAGS.factLabels]);
  });

  it('a stale reorder is a no-op success that purges nothing', async () => {
    moveFactLabel.mockResolvedValue(null);
    expect(await moveFactLabelAction({ id: 1, afterId: null })).toEqual({
      ok: true,
      data: undefined,
    });
    expect(updateTag).not.toHaveBeenCalled();
  });

  it('answers 404, purging nothing, when a rename or toggle finds no label', async () => {
    updateFactLabel.mockResolvedValue({ status: 'missing' });
    setFactLabelVisible.mockResolvedValue(null);

    expect(await updateFactLabelAction({ id: 9, labelEn: 'A', labelFa: 'ب' })).toEqual({
      ok: false,
      status: 404,
    });
    expect(await setFactLabelVisibilityAction({ id: 9, visible: true })).toEqual({
      ok: false,
      status: 404,
    });
    expect(updateTag).not.toHaveBeenCalled();
  });
});
