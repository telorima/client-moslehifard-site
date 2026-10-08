// @vitest-environment node
//
// src/common/services/__tests__/project-repository.test.ts
/**
 * REPOSITORY CONTRACT. The two promises ring 2 makes to ring 3, checked against a real
 * database rather than a mock — a mocked `db` would skip the `.parse()`, which is the only
 * part of this layer worth testing.
 *
 * 1. A missing slug RETURNS NULL. If it threw, every detail route would need a try/catch to
 *    render a 404, and the commonest request an archive site receives — a stale link — would
 *    travel the exception path.
 * 2. A JSON column comes back as REAL DATA. `filters` (prompt 24; `types` until then) is
 *    stored as the string `'{"type":["Residential"]}'`; if it reached a component as that
 *    string, `filters.type` would be undefined and every filter would match nothing.
 *
 * ─── A MIGRATED, NOT SEEDED, TEMPORARY DATABASE ───────────────────────────────────
 * Prompt 7 deletes `legacy/` and, with it, `scripts/seed.ts` and the fixture helper this
 * file used to import to spawn it (`seeded-database.ts`) — that script's entire job was
 * porting `legacy/data/*.js`, which no longer exists. This suite now spawns ONLY
 * `db:migrate` against a throwaway file database and writes its OWN fixture row through
 * `projectRepository.create` — the repository under test is the one thing establishing the
 * fixture, so this asserts the exact contract described above with no dependency on any
 * particular content ever having existed.
 */
import { execFileSync } from 'node:child_process';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';

let dir: string;

/**
 * Imported lazily, after the environment has been stubbed: the module binds its connection
 * URL at import time, so a static import at the top of the file would open whichever
 * database `.env.local` names.
 */
async function projectRepository() {
  return import('../project-repository');
}

beforeAll(() => {
  dir = mkdtempSync(join(tmpdir(), 'kavan-test-db-'));
  const url = `file:${join(dir, 'test.db')}`;

  vi.stubEnv('TURSO_DATABASE_URL', url);
  vi.stubEnv('TURSO_AUTH_TOKEN', '');
  vi.stubEnv('NEXT_PUBLIC_SITE_URL', 'http://localhost:3000');
  vi.stubEnv('ADMIN_PASSWORD', 'test-password');
  vi.stubEnv('SESSION_SECRET', 'test-session-secret-at-least-32-characters-long');
  // Required and absolute, with no default (`common/config/server-env.ts`) — and the schema
  // validates at import time, so this suite cannot import a repository without it. Nothing
  // here writes a file; the key simply has to satisfy the boot.
  vi.stubEnv('UPLOAD_DIR', join(dir, 'uploads'));

  // Inherits the stubbed environment above, same as the deleted `seeded-database.ts` did —
  // that is what stops a developer's local `kavan.db` from becoming the database under test.
  execFileSync('npm', ['run', '--silent', 'db:migrate'], { stdio: 'pipe' });
}, 120_000);

afterAll(() => {
  vi.unstubAllEnvs();
  rmSync(dir, { recursive: true, force: true });
});

describe('projectRepository.bySlug', () => {
  it('returns null for a slug that does not exist', async () => {
    const repo = await projectRepository();

    await expect(repo.bySlug('a-project-that-was-never-built')).resolves.toBeNull();
  });

  it('decodes the JSON filters column into a list per axis key', async () => {
    const repo = await projectRepository();

    // Two types on one row, so this also proves the multi-value case rather than an array
    // that happens to hold one item.
    await repo.create({
      slug: 'darrous-court-residence',
      filters: {
        type: ['Residential', 'Interior Design'],
        status: ['Completed'],
        year: ['2021'],
      },
      sortOrder: 0,
      titleEn: 'Darrous Court Residence',
      titleFa: 'خانه حیاط دروس',
      blurbEn: '',
      blurbFa: '',
      descriptionEn: '',
      descriptionFa: '',
      // The gallery columns are the other JSON pair on this table (prompt 10), encoded by
      // the same `toRow` and decoded by the same `jsonArray` leaf, so they are asserted
      // here rather than in a second near-identical test.
      coverImage: '2026/08/0123456789abcdef0123456789abcdef.jpg',
      coverAltEn: 'The courtyard from the street',
      coverAltFa: 'حیاط از خیابان',
      galleryEn: [{ path: '2026/08/11111111111111111111111111111111.png', alt: 'The stair' }],
      galleryFa: [{ path: '2026/08/11111111111111111111111111111111.png', alt: 'پلکان' }],
      // The fact rows (prompt 21): the fourth JSON column, one list for both locales.
      credits: [{ labelId: 1, valueEn: 'Mansoureh Moslehi', valueFa: 'منصوره مصلحی' }],
    });

    const project = await repo.bySlug('darrous-court-residence');

    expect(project?.filters).toEqual({
      type: ['Residential', 'Interior Design'],
      status: ['Completed'],
      year: ['2021'],
    });
    for (const type of project?.filters.type ?? []) {
      expect(typeof type).toBe('string');
    }

    // The gallery columns make the same round trip: an array in, a JSON string in the
    // column, a real array of objects back out. Nothing downstream calls `JSON.parse`, and
    // a `toRow` that forgot one of these would write `[object Object]` and decode to `[]`
    // — silently, because `jsonArray` degrades rather than throwing.
    expect(project?.galleryEn).toEqual([
      { path: '2026/08/11111111111111111111111111111111.png', alt: 'The stair' },
    ]);
    expect(project?.galleryFa[0]?.alt).toBe('پلکان');
    expect(project?.coverImage).toBe('2026/08/0123456789abcdef0123456789abcdef.jpg');
    // And `credits`, which a `JSON_FIELDS` without it would write as `[object Object]`.
    expect(project?.credits).toEqual([
      { labelId: 1, valueEn: 'Mansoureh Moslehi', valueFa: 'منصوره مصلحی' },
    ]);
  });
});

describe('the archive order', () => {
  /**
   * NEWEST YEAR FIRST, then `sortOrder` within a year. The year is a value in `filters` since
   * prompt 24, so the repository orders by `sortOrder` alone and the SERVICE applies the year
   * (`sortByYearAxis`, reading the subject's year axis) — asserted here against the axes
   * migration 0008 seeds, so the pair is what is pinned, not either half.
   */
  it('orders by the year axis, newest first, and by sortOrder within a year', async () => {
    const repo = await projectRepository();
    const axisRepo = await import('../filter-axis-repository');
    const { sortByYearAxis } = await import('@/common/utils/filters');

    // The lowest `sortOrder` is the OLDEST project on purpose: before this order, the
    // lists followed `sortOrder` alone and put it first.
    const fixtures = [
      { slug: 'order-2016', year: 2016, sortOrder: -50 },
      { slug: 'order-2026-b', year: 2026, sortOrder: 30 },
      { slug: 'order-2025', year: 2025, sortOrder: -10 },
      { slug: 'order-2026-a', year: 2026, sortOrder: 20 },
    ];
    for (const { slug, year, sortOrder } of fixtures) {
      await repo.create({
        slug,
        filters: { status: ['Completed'], year: [String(year)] },
        sortOrder,
        titleEn: slug,
        titleFa: slug,
        blurbEn: '',
        blurbFa: '',
        descriptionEn: '',
        descriptionFa: '',
        coverImage: '',
        coverAltEn: '',
        coverAltFa: '',
        galleryEn: [],
        galleryFa: [],
        credits: [],
      });
    }

    const inOrder = (rows: { slug: string }[]) =>
      rows.map(row => row.slug).filter(slug => slug.startsWith('order-'));

    // The repository: `sortOrder` alone.
    expect(inOrder(await repo.list())).toEqual([
      'order-2016',
      'order-2025',
      'order-2026-a',
      'order-2026-b',
    ]);
    // The service's order, over the seeded axes.
    const axes = await axisRepo.listBySubject('project');
    expect(inOrder(sortByYearAxis(await repo.list(), axes))).toEqual([
      'order-2026-a',
      'order-2026-b',
      'order-2025',
      'order-2016',
    ]);
  });
});
