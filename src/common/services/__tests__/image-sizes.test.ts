// @vitest-environment node
/**
 * `withImageSizes` — the one helper the three content services use to put a photograph's
 * displayed size on a record (prompt 18). The file reads themselves are `upload-store`'s and
 * are tested there against real files; this pins what the helper does with the answers:
 * which images it asks about, that it asks about them all at once, and that an unreadable
 * file leaves `null` rather than failing the record.
 */
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { LocaleImage } from '@/common/schemas/image';

const readStoredImageSize =
  vi.fn<(path: string) => Promise<{ width: number; height: number } | null>>();
vi.mock('../upload-store', () => ({ readStoredImageSize }));

const { withCoverSizes, withImageSizes } = await import('../image-sizes');

const picture = (path: string): LocaleImage => ({ path, alt: path, width: null, height: null });
const record = (cover: string | null, gallery: string[]) => ({
  slug: 'a',
  cover: cover ? picture(cover) : null,
  gallery: gallery.map(picture),
});

beforeEach(() => {
  readStoredImageSize.mockReset();
  readStoredImageSize.mockImplementation(async path =>
    path === 'missing' ? null : { width: 2000, height: 3000 },
  );
});

describe('withImageSizes', () => {
  it('sizes the cover and every gallery image on a detail record', async () => {
    const sized = await withImageSizes(record('c', ['g1', 'g2']));

    expect(sized.cover).toMatchObject({ path: 'c', width: 2000, height: 3000 });
    expect(sized.gallery.map(image => image.width)).toEqual([2000, 2000]);
    expect(sized.slug).toBe('a');
  });

  it('leaves null where the file cannot be read, and does not throw', async () => {
    // A database copy without its upload volume: the render falls back to a fixed frame.
    const sized = await withImageSizes(record('missing', ['g1', 'missing']));

    expect(sized.cover).toMatchObject({ width: null, height: null });
    expect(sized.gallery.map(image => image.width)).toEqual([2000, null]);
  });

  it('reads nothing for a record with no pictures', async () => {
    await withImageSizes(record(null, []));
    expect(readStoredImageSize).not.toHaveBeenCalled();
  });

  it('starts every read before awaiting any — Promise.all, not a loop of awaits', async () => {
    const started: string[] = [];
    let release!: () => void;
    const gate = new Promise<void>(resolve => (release = resolve));
    readStoredImageSize.mockImplementation(async path => {
      started.push(path);
      await gate;
      return { width: 1, height: 1 };
    });

    const pending = withImageSizes(record('c', ['g1', 'g2']));
    // Let the helper run up to its first await.
    await Promise.resolve();
    expect(started).toEqual(['c', 'g1', 'g2']);
    release();
    await pending;
  });

  it('does not mutate the record it was given', async () => {
    const original = record('c', ['g1']);
    await withImageSizes(original);
    expect(original.cover?.width).toBeNull();
  });
});

describe('withCoverSizes — the list screens', () => {
  it('sizes covers only: the grids render no gallery', async () => {
    const sized = await withCoverSizes([record('c1', ['g1']), record(null, ['g2'])]);

    expect(readStoredImageSize.mock.calls.map(([path]) => path)).toEqual(['c1']);
    expect(sized[0]?.cover?.width).toBe(2000);
    expect(sized[0]?.gallery[0]?.width).toBeNull();
    expect(sized[1]?.cover).toBeNull();
  });
});
