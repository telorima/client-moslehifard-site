// @vitest-environment node
/**
 * The cache life of a sized read (prompt 40). A Docker build prerenders with an EMPTY upload
 * directory, so every size it reads is `null`; with `cacheLife('max')` that `null` was kept
 * until a dashboard save, and production served every detail photograph in the fallback box.
 * A cached read now picks its profile AFTER sizing: `'max'` when every picture it measured
 * has a size (or it has none), the short `UNSIZED_CACHE_LIFE` when any does not — and exactly
 * one `cacheLife` call per invocation, as the Next docs ask.
 *
 * The services run here as plain functions (`'use cache'` is a directive string outside the
 * Next compiler); `next/cache` is mocked so the call can be read back.
 */
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { LocaleImage } from '@/common/schemas/image';

const cacheLife = vi.fn();
vi.mock('next/cache', () => ({ cacheLife, cacheTag: vi.fn() }));

const readStoredImageSize =
  vi.fn<(path: string) => Promise<{ width: number; height: number } | null>>();
vi.mock('../upload-store', () => ({ readStoredImageSize }));

const teamList = vi.fn();
vi.mock('../team-member-repository', () => ({ list: teamList }));

const projectBySlug = vi.fn();
const projectList = vi.fn();
vi.mock('../project-repository', () => ({ bySlug: projectBySlug, list: projectList }));
vi.mock('../filter-axis-repository', () => ({ listBySubject: async () => [] }));
vi.mock('../taxonomy-service', () => ({ getPublicTerms: async () => [] }));
vi.mock('../filter-axis-service', () => ({
  getPublicAxes: async () => [],
  catalogFallback: () => () => null,
}));
vi.mock('../fact-label-service', () => ({ getPublicFactLabels: async () => [] }));
vi.mock('@/common/utils/filters', () => ({
  sortByYearAxis: (rows: unknown[]) => rows,
  resolveFilterFacts: () => [],
  buildFilterTaxonomy: () => ({ axes: [], groups: [] }),
}));
// The row-to-record mapping is the schema's and is tested there; here a row IS its record.
vi.mock('@/common/schemas/project', () => ({ toLocaleProject: (row: unknown) => row }));

const { UNSIZED_CACHE_LIFE, allSized } = await import('../image-sizes');
const { getTeamMembers } = await import('../team-member-service');
const { getProject, listProjects } = await import('../project-service');

const picture = (path: string): LocaleImage => ({ path, alt: path, width: null, height: null });
const project = (cover: string | null, gallery: string[]) => ({
  slug: 'adib-apartment',
  cover: cover ? picture(cover) : null,
  gallery: gallery.map(picture),
  credits: [],
  filters: {},
});
const member = (id: number, image: string) => ({
  id,
  nameEn: `Member ${id}`,
  nameFa: `عضو ${id}`,
  roleEn: '',
  roleFa: '',
  image,
  imageAltEn: 'A person',
  imageAltFa: 'یک نفر',
  visible: true,
});

/** Every path sizes except the ones named — a file absent from the volume. */
const missing = (...paths: string[]) =>
  readStoredImageSize.mockImplementation(async path =>
    paths.includes(path) ? null : { width: 1600, height: 900 },
  );

beforeEach(() => {
  cacheLife.mockReset();
  readStoredImageSize.mockReset();
  missing();
});

describe('allSized', () => {
  it('is true for no pictures and for pictures that all carry a size', () => {
    expect(allSized([])).toBe(true);
    expect(allSized([null, { ...picture('a'), width: 3, height: 2 }])).toBe(true);
  });

  it('is false as soon as one picture has no width or no height', () => {
    expect(allSized([{ ...picture('a'), width: 3, height: 2 }, picture('b')])).toBe(false);
    expect(allSized([{ ...picture('a'), width: 3, height: null }])).toBe(false);
  });

  it('names the short preset the prompt recommends: a one-minute revalidate', () => {
    expect(UNSIZED_CACHE_LIFE).toBe('minutes');
  });
});

describe('getProject', () => {
  it("keeps 'max' when the cover and every gallery file measured", async () => {
    projectBySlug.mockResolvedValue(project('c', ['g1', 'g2']));
    const sized = await getProject('adib-apartment', 'en');

    expect(sized?.gallery.map(image => image.width)).toEqual([1600, 1600]);
    expect(cacheLife.mock.calls).toEqual([['max']]);
  });

  it('takes the short profile when one gallery file could not be read', async () => {
    // The production case: the build's empty upload directory answers null for every path.
    missing('g2');
    projectBySlug.mockResolvedValue(project('c', ['g1', 'g2']));
    await getProject('adib-apartment', 'en');

    expect(cacheLife.mock.calls).toEqual([[UNSIZED_CACHE_LIFE]]);
  });

  it("keeps 'max' for a record with no pictures, and for a slug that does not exist", async () => {
    projectBySlug.mockResolvedValue(project(null, []));
    await getProject('adib-apartment', 'en');
    projectBySlug.mockResolvedValue(undefined);
    await getProject('nothing-here', 'en');

    expect(cacheLife.mock.calls).toEqual([['max'], ['max']]);
  });
});

describe('listProjects', () => {
  it('judges the covers only — the grid measures nothing else', async () => {
    // An unreadable GALLERY file is not the list's concern: it never asked about it.
    missing('g1');
    projectList.mockResolvedValue([project('c1', ['g1']), project(null, [])]);
    await listProjects('en');
    expect(cacheLife.mock.calls).toEqual([['max']]);

    cacheLife.mockReset();
    missing('c1');
    await listProjects('en');
    expect(cacheLife.mock.calls).toEqual([[UNSIZED_CACHE_LIFE]]);
  });
});

describe('getTeamMembers', () => {
  it("keeps 'max' when every photograph measured, and goes short when one did not", async () => {
    teamList.mockResolvedValue([member(1, '2026/09/a.png'), member(2, '2026/09/b.png')]);
    await getTeamMembers('en');
    expect(cacheLife.mock.calls).toEqual([['max']]);

    cacheLife.mockReset();
    missing('2026/09/b.png');
    await getTeamMembers('en');
    expect(cacheLife.mock.calls).toEqual([[UNSIZED_CACHE_LIFE]]);
  });
});
