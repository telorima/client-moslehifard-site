// @vitest-environment node
/**
 * The one write to the `about` singleton (prompt 35). Same shape as
 * `contact-actions.test.ts`, with the index card's difference: the service upserts, so
 * there is no 404 branch.
 */
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { CACHE_TAGS } from '@/common/services/cache-tags';

const updateTag = vi.fn();
const upsertAbout = vi.fn();
const readSession = vi.fn();

vi.mock('next/cache', () => ({ updateTag: (...args: unknown[]) => updateTag(...args) }));
vi.mock('@/common/services/about-service', () => ({
  upsertAbout: (...args: unknown[]) => upsertAbout(...args),
}));
vi.mock('@/common/services/session', () => ({ readSession: () => readSession() }));

const { updateAboutAction } = await import('../actions/about-actions');

const VALID = {
  leadEn: 'Lead',
  leadFa: 'آغاز',
  disciplinesEn: '',
  disciplinesFa: '',
  basedEn: 'Tehran',
  basedFa: 'تهران',
  profileHeadingEn: '',
  profileHeadingFa: '',
  nameEn: 'Name',
  nameFa: 'نام',
  roleEn: '',
  roleFa: '',
  bioEn: 'One.\n\nTwo.',
  bioFa: 'یک.',
  portraitImage: '',
  portraitAltEn: 'Old alt',
  portraitAltFa: '',
  cofoundersEn: [],
  cofoundersFa: [],
};

beforeEach(() => {
  vi.clearAllMocks();
  readSession.mockResolvedValue({ status: 'valid', session: { sub: 'admin', iat: 0, exp: 0 } });
  upsertAbout.mockResolvedValue({ id: 1 });
});

describe('updateAboutAction', () => {
  it('refuses an unauthenticated caller before parsing anything', async () => {
    readSession.mockResolvedValue({ status: 'anonymous' });
    expect(await updateAboutAction(VALID)).toEqual({ ok: false, status: 401 });
    expect(upsertAbout).not.toHaveBeenCalled();
    expect(updateTag).not.toHaveBeenCalled();
  });

  it('upserts a valid record and purges the about tag only', async () => {
    expect(await updateAboutAction(VALID)).toEqual({ ok: true, data: undefined });
    expect(upsertAbout).toHaveBeenCalledWith(
      expect.objectContaining({
        leadEn: 'Lead',
        leadFa: 'آغاز',
        portraitImage: null,
        portraitAltEn: 'Old alt',
        portraitAltFa: null,
      }),
    );
    expect(updateTag).toHaveBeenCalledTimes(1);
    expect(updateTag).toHaveBeenCalledWith(CACHE_TAGS.about);
  });

  it('answers 422 for an invalid input and writes nothing', async () => {
    const result = await updateAboutAction({ ...VALID, portraitImage: '../../etc/passwd' });
    expect(result).toMatchObject({ ok: false, status: 422 });
    expect(upsertAbout).not.toHaveBeenCalled();
    expect(updateTag).not.toHaveBeenCalled();
  });

  it('refuses an unknown key', async () => {
    const result = await updateAboutAction({ ...VALID, contact: 'x' });
    expect(result).toMatchObject({ ok: false, status: 422 });
  });

  it('purges nothing when the write fails', async () => {
    upsertAbout.mockRejectedValue(new Error('database is locked'));
    const result = await updateAboutAction(VALID);
    expect(result.ok).toBe(false);
    expect(updateTag).not.toHaveBeenCalled();
  });
});
