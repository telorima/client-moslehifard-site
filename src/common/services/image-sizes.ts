// src/common/services/image-sizes.ts
/**
 * Fill in `LocaleImage.width` / `height` on a record, from the files themselves (prompt 18).
 *
 * ─── WHY IT IS A SERVICE HELPER AND NOT PART OF THE MAPPER ───────────────────────
 * `toLocaleImage` and `toLocaleGallery` are pure and synchronous, and they stay that way: a
 * row maps to a record the same way in a test, a script and a render. A size is a fact about
 * a FILE on the upload volume, which is the upload store's to read (`readStoredImageSize`,
 * the one module that touches `UPLOAD_DIR`). So the mappers answer `null` and this runs
 * AFTER them, in ring 3, inside each content service's existing `'use cache'` +
 * `cacheLife('max')` function. That placement is the whole caching story: a file is read
 * once per cache entry, and again only when a dashboard save purges the entry's tag — the
 * same purge that already refreshes the record whose picture changed.
 *
 * ONE helper for all three sections — projects, design and media all carry `cover` and
 * `gallery` in the same shape — rather than the same loop written into three services.
 *
 * ─── COST ────────────────────────────────────────────────────────────────────────
 * Every read is started at once and awaited together (`Promise.all`), never a loop of
 * awaits: 76 projects is 76 concurrent `open` + 128KB `read` calls, not 76 round trips in a
 * row. Only paths that exist cost anything — a record with no cover has nothing to read, and
 * that is most of the archive today. A LIST passes `{ gallery: false }`: the grids render
 * the cover and nothing else, so reading every gallery file of 76 records for a page that
 * shows none of them would be pure waste. A detail page reads both.
 *
 * `null` survives wherever a file cannot be read (a dev copy of the database with no upload
 * volume, CI's fixture): the render falls back to a fixed frame, and the build never fails
 * on a missing file.
 */
import 'server-only';
import type { LocaleImage } from '@/common/schemas/image';
import { readStoredImageSize } from './upload-store';

/** Any locale-collapsed record with a cover and a gallery — `Project`, `DesignWork`, `Media`. */
interface Pictured {
  cover: LocaleImage | null;
  gallery: LocaleImage[];
}

/**
 * The record with every picture's displayed size filled in where the file can be read.
 *
 * Returns a NEW record; the input is not mutated. `gallery: false` sizes the cover only and
 * leaves the gallery's `null`s, for the list screens.
 */
export async function withImageSizes<T extends Pictured>(
  record: T,
  { gallery = true }: { gallery?: boolean } = {},
): Promise<T> {
  const [cover, sized] = await Promise.all([
    record.cover ? sizeImage(record.cover) : null,
    gallery ? Promise.all(record.gallery.map(sizeImage)) : record.gallery,
  ]);
  return { ...record, cover, gallery: sized };
}

/** A list of records, all at once. */
export function withCoverSizes<T extends Pictured>(records: readonly T[]): Promise<T[]> {
  return Promise.all(records.map(record => withImageSizes(record, { gallery: false })));
}

async function sizeImage(image: LocaleImage): Promise<LocaleImage> {
  const size = await readStoredImageSize(image.path);
  return size ? { ...image, ...size } : image;
}
