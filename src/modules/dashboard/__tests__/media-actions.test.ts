// @vitest-environment node
/**
 * The media write actions. Covers what is specific to this resource — the related-project
 * select's `''` -> `null` transform — plus the same authorization and tag-purge shape every
 * action in this module carries. See `project-actions.test.ts` for the fuller narration.
 */
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { CACHE_TAGS, mediaTag } from '@/common/services/cache-tags';
import type { MediaRow } from '@/common/schemas/media';
import { MEDIA_SECTION_KEYS } from '@/common/schemas/detail-layout';

const updateTag = vi.fn();
const createMediaEntry = vi.fn();
const updateMediaEntry = vi.fn();
const deleteMediaEntry = vi.fn();
const moveMediaEntry = vi.fn();
const getMediaRowById = vi.fn();
const readSession = vi.fn();
const filterIssues = vi.fn();
const unknownFactLabelErrors = vi.fn();

vi.mock('next/cache', () => ({
  updateTag: (...args: unknown[]) => updateTag(...args),
  revalidateTag: vi.fn(),
}));

vi.mock('@/common/services/media-service', () => ({
  createMediaEntry: (...args: unknown[]) => createMediaEntry(...args),
  updateMediaEntry: (...args: unknown[]) => updateMediaEntry(...args),
  deleteMediaEntry: (...args: unknown[]) => deleteMediaEntry(...args),
  moveMediaEntry: (...args: unknown[]) => moveMediaEntry(...args),
  getMediaRowById: (...args: unknown[]) => getMediaRowById(...args),
}));

vi.mock('@/common/services/session', () => ({ readSession: () => readSession() }));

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

const { createMediaAction, deleteMediaAction, moveMediaAction, updateMediaAction } =
  await import('../actions/media-actions');

/** The axis values, one `filters` object since prompt 24. */
const FILTERS = { type: ['Publication'], year: ['2021'] };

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
  slug: 'archdaily-qeytarieh-08',
  filters: FILTERS,
  projectSlug: '',
  titleEn: 'Qeytarieh 08 on ArchDaily',
  // REQUIRED IN BOTH LANGUAGES since prompt 14.
  titleFa: 'قیطریه ۰۸ در آرک‌دیلی',
  blurbEn: '',
  blurbFa: '',
  excerptEn: '',
  excerptFa: '',
  contextEn: '',
  contextFa: '',
  // No photograph — the state of every seeded record, and since prompt 14 the state that
  // renders an empty frame rather than the related project's drawing. `strictObject`
  // requires the keys, `gallery` included: this table gained one in prompt 14.
  coverImage: '',
  coverAltEn: '',
  coverAltFa: '',
  gallery: [],
  credits: [],
  // Prompt 26. Required like `gallery`: `strictObject` requires the key.
  videos: [],
  // The vertical page in the default order (prompt 28) — the state of every existing entry.
  layout: 'vertical',
  sectionOrder: [...MEDIA_SECTION_KEYS],
  showCover: true,
};

const row = (overrides: Partial<MediaRow> = {}): MediaRow =>
  ({
    id: 5,
    slug: 'archdaily-qeytarieh-08',
    filters: FILTERS,
    projectSlug: null,
    sortOrder: 0,
    titleEn: 'Qeytarieh 08 on ArchDaily',
    titleFa: '',
    blurbEn: '',
    blurbFa: '',
    excerptEn: '',
    excerptFa: '',
    contextEn: '',
    contextFa: '',
    createdAt: new Date('2024-01-01'),
    updatedAt: new Date('2024-01-01'),
    ...overrides,
  }) as MediaRow;

beforeEach(() => {
  vi.clearAllMocks();
  // Every value is a declared term unless a test says otherwise.
  filterIssues.mockResolvedValue([]);
  unknownFactLabelErrors.mockResolvedValue({});
  readSession.mockResolvedValue({ status: 'valid', session: { sub: 'admin', iat: 0, exp: 0 } });
  createMediaEntry.mockResolvedValue(row());
  updateMediaEntry.mockResolvedValue(row());
  deleteMediaEntry.mockResolvedValue(true);
  moveMediaEntry.mockResolvedValue(null);
  getMediaRowById.mockResolvedValue(row());
});

describe('authorization', () => {
  it('refuses every write with 401 when unauthenticated, and touches nothing', async () => {
    readSession.mockResolvedValue({ status: 'anonymous' });

    const results = await Promise.all([
      createMediaAction(VALID),
      updateMediaAction(5, VALID),
      deleteMediaAction(5),
      moveMediaAction({ id: 5, afterId: null }),
    ]);

    for (const result of results) expect(result).toEqual({ ok: false, status: 401 });
    expect(createMediaEntry).not.toHaveBeenCalled();
    expect(updateTag).not.toHaveBeenCalled();
  });
});

describe('the related-project field', () => {
  it('converts the select’s empty sentinel to null', async () => {
    await createMediaAction({ ...VALID, projectSlug: '' });
    const [payload] = createMediaEntry.mock.calls[0] as [Record<string, unknown>];
    expect(payload.projectSlug).toBeNull();
  });

  it('passes a chosen project slug through unchanged', async () => {
    await createMediaAction({ ...VALID, projectSlug: 'qeytarieh-08-residence' });
    const [payload] = createMediaEntry.mock.calls[0] as [Record<string, unknown>];
    expect(payload.projectSlug).toBe('qeytarieh-08-residence');
  });
});

describe('validation', () => {
  it('rejects a type with no term, 422, naming the field, and writes nothing', async () => {
    // The taxonomy stopped being a `z.enum` in prompt 9 — it is a table lookup in the
    // service now, so this drives that lookup rather than a schema. What is asserted is the
    // envelope the form binds against and, as with every other rejection here, that the
    // write never happened: a 422 returned after the row was written is still a bad write.
    filterIssues.mockResolvedValue([
      {
        axis: axis('media', 'type', 'single'),
        key: 'type',
        message: '“Podcast” is not a “Kind” term.',
      },
    ]);

    const result = await createMediaAction({
      ...VALID,
      filters: { ...FILTERS, type: ['Podcast'] },
    });

    if (result.ok) throw new Error('unreachable');
    expect(result.status).toBe(422);
    expect(result.body).toHaveProperty(['filters.type.0']);
    expect(createMediaEntry).not.toHaveBeenCalled();
    expect(updateTag).not.toHaveBeenCalled();
  });

  it('asks about the whole filters object, for the MEDIA subject', async () => {
    // Asking about the wrong subject would silently accept a project status on a media entry.
    await createMediaAction(VALID);
    expect(filterIssues).toHaveBeenCalledWith('media', FILTERS);
  });

  it('REFUSES the retired fields — outlet, author, facts, type, year (prompt 24)', async () => {
    for (const retired of [
      { type: 'Publication' },
      { year: '2021' },
      { outletEn: 'ArchDaily' },
      { authorFa: '' },
      { factsEn: [] },
    ]) {
      const result = await createMediaAction({ ...VALID, ...retired });
      expect(result.ok).toBe(false);
    }
    expect(createMediaEntry).not.toHaveBeenCalled();
  });

  it('rejects an unknown key', async () => {
    const result = await createMediaAction({ ...VALID, sortOrder: -1 });
    expect(result.ok).toBe(false);
  });
});

describe('the write path', () => {
  it('creates and purges the collection and the new instance tag', async () => {
    createMediaEntry.mockResolvedValue(row({ slug: 'new-press' }));

    const result = await createMediaAction({ ...VALID, slug: 'new-press' });

    expect(result).toEqual({ ok: true, data: { slug: 'new-press' } });
    expect(updateTag).toHaveBeenCalledWith(CACHE_TAGS.media);
    expect(updateTag).toHaveBeenCalledWith(mediaTag('new-press'));
  });

  it('purges the old slug too on a rename', async () => {
    getMediaRowById.mockResolvedValue(row({ slug: 'old' }));
    updateMediaEntry.mockResolvedValue(row({ slug: 'new' }));

    await updateMediaAction(5, { ...VALID, slug: 'new' });

    expect(updateTag).toHaveBeenCalledWith(mediaTag('new'));
    expect(updateTag).toHaveBeenCalledWith(mediaTag('old'));
  });

  it('deletes and purges the instance tag read before the delete', async () => {
    getMediaRowById.mockResolvedValue(row({ slug: 'doomed' }));

    const result = await deleteMediaAction(5);

    expect(result).toEqual({ ok: true, data: undefined });
    expect(updateTag).toHaveBeenCalledWith(mediaTag('doomed'));
  });
});

/**
 * THE VIDEOS (prompt 26). The action re-validates what the form sent — a stored path is an
 * ordinary form value on the way back, so a crafted submission is the case that matters —
 * and writes the list in order with an empty poster as `null`.
 */
describe('videos', () => {
  const VIDEO = '2026/09/0123456789abcdef0123456789abcdef.mp4';
  const WEBM = '2026/09/11111111111111111111111111111111.webm';
  const POSTER = '2026/09/22222222222222222222222222222222.jpg';

  it.each([
    ['a traversal', '../../etc/passwd'],
    ['an image path', POSTER],
    ['an empty row', ''],
    ['a QuickTime extension', '2026/09/0123456789abcdef0123456789abcdef.mov'],
  ])(
    'refuses a video item whose path is %s, 422 on `videos`, writing nothing',
    async (_l, path) => {
      const result = await createMediaAction({
        ...VALID,
        videos: [{ path, poster: '', captionEn: '', captionFa: '' }],
      });

      if (result.ok) throw new Error('unreachable');
      expect(result.status).toBe(422);
      expect(result.body).toHaveProperty(['videos']);
      expect(createMediaEntry).not.toHaveBeenCalled();
      expect(updateTag).not.toHaveBeenCalled();
    },
  );

  it('refuses a VIDEO path as the poster', async () => {
    const result = await createMediaAction({
      ...VALID,
      videos: [{ path: VIDEO, poster: WEBM, captionEn: '', captionFa: '' }],
    });
    expect(result.ok).toBe(false);
  });

  it('writes a valid list in order, the empty poster as null, and purges the entry', async () => {
    const videos = [
      { path: WEBM, poster: '', captionEn: '', captionFa: 'فقط فارسی' },
      { path: VIDEO, poster: POSTER, captionEn: 'The lecture', captionFa: 'سخنرانی' },
    ];
    const result = await updateMediaAction(5, { ...VALID, videos });

    expect(result).toEqual({ ok: true, data: { slug: 'archdaily-qeytarieh-08' } });
    const [, payload] = updateMediaEntry.mock.calls[0] as [number, Record<string, unknown>];
    expect(payload.videos).toEqual([
      { path: WEBM, poster: null, captionEn: '', captionFa: 'فقط فارسی' },
      { path: VIDEO, poster: POSTER, captionEn: 'The lecture', captionFa: 'سخنرانی' },
    ]);
    expect(updateTag).toHaveBeenCalledWith(CACHE_TAGS.media);
    expect(updateTag).toHaveBeenCalledWith(mediaTag('archdaily-qeytarieh-08'));
  });

  it('round-trips: the stored list reads back as the same form rows', async () => {
    const { toMediaFormValues } = await import('../schemas/media-form');
    const { mediaRowSchema } = await import('@/common/schemas/media');
    const stored = JSON.stringify([
      { path: VIDEO, poster: POSTER, captionEn: 'The lecture', captionFa: 'سخنرانی' },
      { path: WEBM, poster: null, captionEn: '', captionFa: '' },
    ]);
    const parsedVideos = mediaRowSchema.shape.videos.parse(stored);

    // `row()` is a partial fixture; the mapper reads every list column.
    const storedRow = row({ galleryEn: [], galleryFa: [], credits: [], videos: parsedVideos });
    expect(toMediaFormValues(storedRow).videos).toEqual([
      { path: VIDEO, poster: POSTER, captionEn: 'The lecture', captionFa: 'سخنرانی' },
      { path: WEBM, poster: '', captionEn: '', captionFa: '' },
    ]);
  });
});

/** THE LAYOUT (prompt 28) — the media keys, the same rules as the design work's. */
describe('the layout', () => {
  it('writes the default order as NULL and a custom one as the array', async () => {
    await updateMediaAction(5, { ...VALID, layout: 'split' });
    const [, first] = updateMediaEntry.mock.calls[0] as [number, Record<string, unknown>];
    expect(first.layout).toBe('split');
    expect(first.sectionOrder).toBeNull();

    const sectionOrder = ['videos', 'facts', 'note', 'photos', 'related', 'gallery'];
    await updateMediaAction(5, { ...VALID, sectionOrder });
    const [, second] = updateMediaEntry.mock.calls[1] as [number, Record<string, unknown>];
    expect(second.sectionOrder).toEqual(sectionOrder);
  });

  it('refuses a design key in a media order, 422 on `sectionOrder`', async () => {
    const sectionOrder = ['videos', 'facts', 'note', 'photos', 'related', 'pdf'];
    const result = await updateMediaAction(5, { ...VALID, sectionOrder });
    if (result.ok) throw new Error('unreachable');
    expect(result.status).toBe(422);
    expect(result.body).toHaveProperty('sectionOrder');
    expect(updateMediaEntry).not.toHaveBeenCalled();
  });
});

/** THE COVER SWITCH (prompt 31): a required boolean, written through as it is. */
describe('the cover switch', () => {
  it('writes showCover through, off and on', async () => {
    await updateMediaAction(5, { ...VALID, showCover: false });
    const [, off] = updateMediaEntry.mock.calls[0] as [number, Record<string, unknown>];
    expect(off.showCover).toBe(false);

    await updateMediaAction(5, VALID);
    const [, on] = updateMediaEntry.mock.calls[1] as [number, Record<string, unknown>];
    expect(on.showCover).toBe(true);
  });

  it('refuses a non-boolean showCover with a 422, and writes nothing', async () => {
    const result = await updateMediaAction(5, { ...VALID, showCover: 1 });
    if (result.ok) throw new Error('unreachable');
    expect(result.status).toBe(422);
    expect(result.body).toHaveProperty('showCover');
    expect(updateMediaEntry).not.toHaveBeenCalled();
  });
});
