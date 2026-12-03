// @vitest-environment node
/**
 * The one write to the `home_backdrop` singleton (prompt 46). `about-actions.test.ts`'s
 * shape: 401 before parsing, 422 on a bad path or an unknown key, one tag purged on
 * success, nothing purged on a failed write. No 404 branch — the service upserts.
 */
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { CACHE_TAGS } from '@/common/services/cache-tags';

const updateTag = vi.fn();
const updateHomeBackdrop = vi.fn();
const readSession = vi.fn();

vi.mock('next/cache', () => ({ updateTag: (...args: unknown[]) => updateTag(...args) }));
vi.mock('@/common/services/home-backdrop-service', () => ({
  updateHomeBackdrop: (...args: unknown[]) => updateHomeBackdrop(...args),
}));
vi.mock('@/common/services/session', () => ({ readSession: () => readSession() }));

const { updateHomeBackdropAction } = await import('../actions/home-backdrop-actions');

const PATH = '2026/11/0123456789abcdef0123456789abcdef.png';
const VALID = { nightImage: PATH, dayImage: '' };

beforeEach(() => {
  vi.clearAllMocks();
  readSession.mockResolvedValue({ status: 'valid', session: { sub: 'admin', iat: 0, exp: 0 } });
  updateHomeBackdrop.mockResolvedValue({ id: 1 });
});

describe('updateHomeBackdropAction', () => {
  it('refuses an unauthenticated caller before parsing anything', async () => {
    readSession.mockResolvedValue({ status: 'anonymous' });
    expect(await updateHomeBackdropAction(VALID)).toEqual({ ok: false, status: 401 });
    expect(updateHomeBackdrop).not.toHaveBeenCalled();
    expect(updateTag).not.toHaveBeenCalled();
  });

  it('saves the paths, an empty field as NULL, and purges the home-backdrop tag only', async () => {
    expect(await updateHomeBackdropAction(VALID)).toEqual({ ok: true, data: undefined });
    expect(updateHomeBackdrop).toHaveBeenCalledWith({ nightImage: PATH, dayImage: null });
    expect(updateTag).toHaveBeenCalledTimes(1);
    expect(updateTag).toHaveBeenCalledWith(CACHE_TAGS.homeBackdrop);
  });

  it('answers 422 for a path /api/uploads did not generate, and writes nothing', async () => {
    const result = await updateHomeBackdropAction({ ...VALID, dayImage: '../../etc/passwd' });
    expect(result).toMatchObject({ ok: false, status: 422 });
    expect(updateHomeBackdrop).not.toHaveBeenCalled();
    expect(updateTag).not.toHaveBeenCalled();
  });

  it('answers 422 for a shipped public file, which is not an upload', async () => {
    const result = await updateHomeBackdropAction({ ...VALID, nightImage: '/home/landing.webp' });
    expect(result).toMatchObject({ ok: false, status: 422 });
  });

  it('refuses an unknown key', async () => {
    const result = await updateHomeBackdropAction({ ...VALID, nightAltEn: 'x' });
    expect(result).toMatchObject({ ok: false, status: 422 });
  });

  it('purges nothing when the write fails', async () => {
    updateHomeBackdrop.mockRejectedValue(new Error('database is locked'));
    const result = await updateHomeBackdropAction(VALID);
    expect(result.ok).toBe(false);
    expect(updateTag).not.toHaveBeenCalled();
  });
});
