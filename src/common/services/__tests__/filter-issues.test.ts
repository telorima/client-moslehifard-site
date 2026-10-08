// @vitest-environment node
//
// src/common/services/__tests__/filter-issues.test.ts
/**
 * THE WRITE-TIME FILTER CHECK (prompt 24) — `filterIssues`, which `checkFilters` turns into a
 * 422 — against a REAL migrated database, because its whole job is reading two tables: the
 * axes migration 0008 seeds, and terms written here through the real repository.
 *
 * Pinned: an unknown axis key, a missing required axis, an unknown term, two values on a
 * single axis, a year out of bounds — and the rule that HIDDEN axes and HIDDEN terms still
 * validate, and that a hidden axis is not required. Plus the axis service's own refusals: a
 * term on a year axis, a delete while a record carries a value, and the terms going with a
 * deleted axis.
 *
 * Same set-up as `project-repository.test.ts`: `db:migrate` against a throwaway file, with
 * the environment stubbed first so a developer's own `kavan.db` is never the one under test.
 */
import { execFileSync } from 'node:child_process';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';

let dir: string;

beforeAll(async () => {
  dir = mkdtempSync(join(tmpdir(), 'kavan-test-db-'));
  vi.stubEnv('TURSO_DATABASE_URL', `file:${join(dir, 'test.db')}`);
  vi.stubEnv('TURSO_AUTH_TOKEN', '');
  vi.stubEnv('NEXT_PUBLIC_SITE_URL', 'http://localhost:3000');
  vi.stubEnv('ADMIN_PASSWORD', 'test-password');
  vi.stubEnv('SESSION_SECRET', 'test-session-secret-at-least-32-characters-long');
  vi.stubEnv('UPLOAD_DIR', join(dir, 'uploads'));
  execFileSync('npm', ['run', '--silent', 'db:migrate'], { stdio: 'pipe' });

  // The terms — the seed script's job in real life, written here through the repository.
  const terms = await import('../taxonomy-repository');
  for (const [axis, value, visible] of [
    ['type', 'Residential', true],
    ['type', 'Office', true],
    // HIDDEN: off the rail, still a valid value on a record that carries it.
    ['status', 'Completed', false],
    ['scale', 'Medium', true],
  ] as const) {
    await terms.create({
      subject: 'project',
      axis,
      value,
      labelEn: value,
      labelFa: value,
      sortOrder: 0,
      visible,
    });
  }
}, 120_000);

afterAll(() => {
  vi.unstubAllEnvs();
  rmSync(dir, { recursive: true, force: true });
});

const VALID = {
  type: ['Residential', 'Office'],
  status: ['Completed'],
  scale: ['Medium'],
  year: ['2021'],
};

async function issues(filters: Record<string, string[]>) {
  const { filterIssues } = await import('../taxonomy-service');
  return filterIssues('project', filters);
}

describe('filterIssues', () => {
  it('passes a record whose every key is an axis and every value a term — a HIDDEN term too', async () => {
    // `Completed` is hidden: hiding takes it off the rail, not off the records carrying it.
    await expect(issues(VALID)).resolves.toEqual([]);
  });

  it('refuses a key that names no axis of the subject, with no axis attached', async () => {
    const found = await issues({ ...VALID, colour: ['red'] });
    expect(found).toHaveLength(1);
    expect(found[0]).toMatchObject({ axis: null, key: 'colour' });
  });

  it('refuses a missing REQUIRED axis, naming it', async () => {
    const { scale: _scale, ...rest } = VALID;
    void _scale;
    const found = await issues(rest);
    expect(found).toHaveLength(1);
    expect(found[0]?.axis?.key).toBe('scale');
    expect(found[0]?.message).toBe('Choose a value for “Scale”.');
  });

  it('refuses a value that is not a term on its axis', async () => {
    const found = await issues({ ...VALID, type: ['Residential', 'Submarine'] });
    expect(found.map(issue => issue.key)).toEqual(['type']);
    expect(found[0]?.message).toContain('“Submarine” is not a “Type” term');
  });

  it('refuses two values on a single axis, and a year out of bounds or not a year', async () => {
    expect((await issues({ ...VALID, scale: ['Medium', 'Medium'] }))[0]?.key).toBe('scale');
    for (const year of ['3000', '1899', '20a1', '21']) {
      const found = await issues({ ...VALID, year: [year] });
      expect(found.map(issue => issue.key)).toEqual(['year']);
    }
  });

  it('keeps a HIDDEN axis valid, and never required', async () => {
    const axes = await import('../filter-axis-service');
    const terms = await import('../taxonomy-service');

    const created = await axes.createFilterAxis({
      subject: 'project',
      key: 'region',
      labelEn: 'Region',
      labelFa: 'منطقه',
      kind: 'single',
      required: true,
    });
    if (created.status !== 'created') throw new Error('unreachable');
    await terms.createTaxonomyTerm({
      subject: 'project',
      axis: 'region',
      value: 'north',
      labelEn: 'North',
      labelFa: 'شمال',
      visible: true,
    });

    // Visible and required: a record without it is refused.
    expect((await issues(VALID)).map(issue => issue.key)).toEqual(['region']);

    // Hidden: a record carrying a value still validates, and one without it is not refused.
    await axes.setFilterAxisVisible(created.axis.id, false);
    await expect(issues({ ...VALID, region: ['north'] })).resolves.toEqual([]);
    await expect(issues(VALID)).resolves.toEqual([]);
  });
});

describe('the axis service', () => {
  it('refuses a term on a year axis, and on a key no axis has', async () => {
    const terms = await import('../taxonomy-service');
    const base = {
      subject: 'project' as const,
      value: '2021',
      labelEn: 'x',
      labelFa: 'x',
      visible: true,
    };
    await expect(terms.createTaxonomyTerm({ ...base, axis: 'year' })).resolves.toEqual({
      status: 'no-axis',
    });
    await expect(terms.createTaxonomyTerm({ ...base, axis: 'colour' })).resolves.toEqual({
      status: 'no-axis',
    });
  });

  it('refuses a duplicate key, places a new axis LAST and not required', async () => {
    const axes = await import('../filter-axis-service');
    const duplicate = await axes.createFilterAxis({
      subject: 'project',
      key: 'type',
      labelEn: 'Kind',
      labelFa: 'گونه',
      kind: 'multi',
      required: false,
    });
    expect(duplicate.status).toBe('duplicate');

    const created = await axes.createFilterAxis({
      subject: 'project',
      key: 'era',
      labelEn: 'Era',
      labelFa: 'دوره',
      kind: 'single',
      required: false,
    });
    const all = await axes.listFilterAxisRows('project');
    expect(all.at(-1)?.key).toBe('era');
    expect(created.status === 'created' && created.axis.visible).toBe(true);
  });

  it('refuses to delete an axis a record carries a value on — with the count', async () => {
    const axes = await import('../filter-axis-service');
    const projects = await import('../project-repository');
    await projects.create({
      slug: 'a-house-with-a-region',
      filters: { ...VALID, region: ['north'] },
      sortOrder: 0,
      titleEn: 'A House',
      titleFa: 'یک خانه',
      blurbEn: '',
      blurbFa: '',
      descriptionEn: '',
      descriptionFa: '',
      coverImage: null,
      coverAltEn: null,
      coverAltFa: null,
      galleryEn: [],
      galleryFa: [],
      credits: [],
    });

    const region = (await axes.listFilterAxisRows('project')).find(axis => axis.key === 'region');
    if (!region) throw new Error('unreachable');
    await expect(axes.deleteFilterAxis(region.id)).resolves.toEqual({ status: 'in-use', count: 1 });
    await expect(axes.getFilterAxisUsage('project')).resolves.toMatchObject({ region: 1 });
  });

  it('deletes an unused axis together with its terms', async () => {
    const axes = await import('../filter-axis-service');
    const terms = await import('../taxonomy-service');
    const era = (await axes.listFilterAxisRows('project')).find(axis => axis.key === 'era');
    if (!era) throw new Error('unreachable');
    await terms.createTaxonomyTerm({
      subject: 'project',
      axis: 'era',
      value: 'Qajar',
      labelEn: 'Qajar',
      labelFa: 'قاجار',
      visible: true,
    });

    const outcome = await axes.deleteFilterAxis(era.id);

    expect(outcome.status).toBe('deleted');
    const left = await terms.listTaxonomyRows('project');
    expect(left.some(term => term.axis === 'era')).toBe(false);
  });
});
