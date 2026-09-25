// @vitest-environment node
/**
 * The team write actions (prompt 23), tested at the trust boundary — the shape of
 * `fact-label-actions.test.ts`:
 *
 *  1. An unauthorized call touches NOTHING.
 *  2. Validation answers 422 with field-keyed errors: both names required, a photograph
 *     needs a description in both languages, and `strictObject` refuses a key it does not
 *     know (a create cannot set `visible` or `sortOrder`).
 *  3. THE PURGE: `team`, once, from the `cache-tags` vocabulary — the move included, since
 *     the order is `/about`'s — and nothing at all on a failure or a no-op.
 *
 * The service is mocked, so this is the action's own logic and nothing below it.
 */
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { CACHE_TAGS } from '@/common/services/cache-tags';
import type { TeamMemberRow } from '@/common/schemas/team-member';

const updateTag = vi.fn();

const createTeamMember = vi.fn();
const updateTeamMember = vi.fn();
const setTeamMemberVisible = vi.fn();
const deleteTeamMember = vi.fn();
const moveTeamMember = vi.fn();

const readSession = vi.fn();

vi.mock('next/cache', () => ({ updateTag: (...args: unknown[]) => updateTag(...args) }));

vi.mock('@/common/services/team-member-service', () => ({
  createTeamMember: (...args: unknown[]) => createTeamMember(...args),
  updateTeamMember: (...args: unknown[]) => updateTeamMember(...args),
  setTeamMemberVisible: (...args: unknown[]) => setTeamMemberVisible(...args),
  deleteTeamMember: (...args: unknown[]) => deleteTeamMember(...args),
  moveTeamMember: (...args: unknown[]) => moveTeamMember(...args),
}));

vi.mock('@/common/services/session', () => ({ readSession: () => readSession() }));

const {
  createTeamMemberAction,
  deleteTeamMemberAction,
  moveTeamMemberAction,
  setTeamMemberVisibilityAction,
  updateTeamMemberAction,
} = await import('../actions/team-member-actions');

const PHOTO = '2026/09/0123456789abcdef0123456789abcdef.webp';

const member = (overrides: Partial<TeamMemberRow> = {}): TeamMemberRow => ({
  id: 1,
  nameEn: 'Sara Ahmadi',
  nameFa: 'سارا احمدی',
  roleEn: 'Architect',
  roleFa: 'معمار',
  image: null,
  imageAltEn: '',
  imageAltFa: '',
  sortOrder: 0,
  visible: true,
  createdAt: new Date('2026-09-25'),
  updatedAt: new Date('2026-09-25'),
  ...overrides,
});

const VALID = {
  nameEn: 'Sara Ahmadi',
  nameFa: 'سارا احمدی',
  roleEn: '',
  roleFa: '',
  image: '',
  imageAltEn: '',
  imageAltFa: '',
};

const purged = () => updateTag.mock.calls.map(([tag]) => tag as string);

beforeEach(() => {
  vi.clearAllMocks();
  readSession.mockResolvedValue({ status: 'valid', session: { sub: 'admin', iat: 0, exp: 0 } });
  createTeamMember.mockResolvedValue(member({ id: 7 }));
  updateTeamMember.mockResolvedValue(member());
  setTeamMemberVisible.mockResolvedValue(member({ visible: false }));
  deleteTeamMember.mockResolvedValue(true);
  moveTeamMember.mockResolvedValue({ moved: member() });
});

describe('authorization', () => {
  it('refuses every write with 401 and touches nothing', async () => {
    readSession.mockResolvedValue({ status: 'anonymous' });

    const results = await Promise.all([
      createTeamMemberAction(VALID),
      updateTeamMemberAction({ id: 1, ...VALID }),
      setTeamMemberVisibilityAction({ id: 1, visible: false }),
      deleteTeamMemberAction(1),
      moveTeamMemberAction({ id: 1, afterId: null }),
    ]);

    for (const result of results) expect(result).toEqual({ ok: false, status: 401 });
    for (const service of [
      createTeamMember,
      updateTeamMember,
      setTeamMemberVisible,
      deleteTeamMember,
      moveTeamMember,
    ]) {
      expect(service).not.toHaveBeenCalled();
    }
    expect(updateTag).not.toHaveBeenCalled();
  });
});

describe('validation', () => {
  it('requires both names, and a whitespace name is empty', async () => {
    const result = await createTeamMemberAction({ ...VALID, nameEn: '', nameFa: '   ' });

    expect(result).toEqual({
      ok: false,
      status: 422,
      body: expect.objectContaining({ nameEn: expect.any(Array), nameFa: expect.any(Array) }),
    });
    expect(createTeamMember).not.toHaveBeenCalled();
    expect(updateTag).not.toHaveBeenCalled();
  });

  it('requires a description in BOTH languages once there is a photograph', async () => {
    const result = await createTeamMemberAction({ ...VALID, image: PHOTO, imageAltEn: 'Sara' });

    expect(result).toEqual({
      ok: false,
      status: 422,
      body: { imageAltFa: [expect.stringContaining('Persian')] },
    });
    expect(createTeamMember).not.toHaveBeenCalled();
  });

  it('refuses a path /api/uploads did not generate', async () => {
    const result = await createTeamMemberAction({
      ...VALID,
      image: '../../etc/passwd',
      imageAltEn: 'x',
      imageAltFa: 'x',
    });
    expect(result).toMatchObject({ ok: false, status: 422 });
    expect(createTeamMember).not.toHaveBeenCalled();
  });

  it('refuses a key it does not know — a create cannot set its own visibility', async () => {
    const result = await createTeamMemberAction({ ...VALID, visible: false });
    expect(result).toMatchObject({ ok: false, status: 422 });
    expect(createTeamMember).not.toHaveBeenCalled();
  });

  it('refuses a malformed id on delete and on the toggle', async () => {
    expect(await deleteTeamMemberAction('1')).toMatchObject({ ok: false, status: 422 });
    expect(await setTeamMemberVisibilityAction({ id: 0, visible: true })).toMatchObject({
      ok: false,
      status: 422,
    });
    expect(deleteTeamMember).not.toHaveBeenCalled();
    expect(setTeamMemberVisible).not.toHaveBeenCalled();
  });
});

describe('writes, and the purge', () => {
  it('creates with the fields only, and purges `team`', async () => {
    const withPhoto = { ...VALID, image: PHOTO, imageAltEn: 'Sara', imageAltFa: 'سارا' };
    const result = await createTeamMemberAction(withPhoto);

    expect(result).toEqual({ ok: true, data: { id: 7 } });
    expect(createTeamMember).toHaveBeenCalledWith(withPhoto);
    expect(purged()).toEqual([CACHE_TAGS.team]);
  });

  it('updates by id, and purges `team`', async () => {
    const result = await updateTeamMemberAction({ id: 3, ...VALID, roleEn: 'Architect' });

    expect(result).toEqual({ ok: true, data: undefined });
    expect(updateTeamMember).toHaveBeenCalledWith(3, { ...VALID, roleEn: 'Architect' });
    expect(purged()).toEqual([CACHE_TAGS.team]);
  });

  it('answers 404 for an id that is gone, and purges nothing', async () => {
    updateTeamMember.mockResolvedValue(null);
    setTeamMemberVisible.mockResolvedValue(null);
    deleteTeamMember.mockResolvedValue(false);

    expect(await updateTeamMemberAction({ id: 9, ...VALID })).toEqual({ ok: false, status: 404 });
    expect(await setTeamMemberVisibilityAction({ id: 9, visible: true })).toEqual({
      ok: false,
      status: 404,
    });
    expect(await deleteTeamMemberAction(9)).toEqual({ ok: false, status: 404 });
    expect(updateTag).not.toHaveBeenCalled();
  });

  it('hides a member and purges `team`', async () => {
    expect(await setTeamMemberVisibilityAction({ id: 1, visible: false })).toEqual({
      ok: true,
      data: undefined,
    });
    expect(setTeamMemberVisible).toHaveBeenCalledWith(1, false);
    expect(purged()).toEqual([CACHE_TAGS.team]);
  });

  it('deletes a member and purges `team`', async () => {
    expect(await deleteTeamMemberAction(1)).toEqual({ ok: true, data: undefined });
    expect(purged()).toEqual([CACHE_TAGS.team]);
  });

  it('a MOVE purges `team` too — the order is the page’s', async () => {
    expect(await moveTeamMemberAction({ id: 2, afterId: null })).toEqual({
      ok: true,
      data: undefined,
    });
    expect(moveTeamMember).toHaveBeenCalledWith(2, null);
    expect(purged()).toEqual([CACHE_TAGS.team]);
  });

  it('a no-op move answers success and purges nothing', async () => {
    moveTeamMember.mockResolvedValue(null);
    expect(await moveTeamMemberAction({ id: 2, afterId: 1 })).toEqual({
      ok: true,
      data: undefined,
    });
    expect(updateTag).not.toHaveBeenCalled();
  });
});
