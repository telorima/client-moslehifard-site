// @vitest-environment node
//
// src/common/services/__tests__/migration-0008.test.ts
/**
 * MIGRATION 0008'S HAND-WRITTEN SQL (prompt 24), run for real against an in-memory libSQL
 * database: migrations 0000–0007 build the schema as it was, one row of each subject is
 * written in the OLD shape, and 0008 runs over them — the same statements the compose
 * migrator runs on deploy.
 *
 * Pinned: the axes are seeded; every row's `filters` is backfilled from its retired columns
 * (an empty value as no value, never `[""]`); the fixed fields are PREPENDED to the fact rows
 * in the prompt's order, before the rows a record already had; Area's Persian side carries
 * Persian digits; a design work's team is joined per locale; a row empty on BOTH sides is
 * skipped and a one-sided one kept; and every row and every retired column survive.
 */
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { createClient, type Client } from '@libsql/client';
import { beforeAll, describe, expect, it } from 'vitest';

const DRIZZLE = join(process.cwd(), 'drizzle');
const journal = JSON.parse(readFileSync(join(DRIZZLE, 'meta', '_journal.json'), 'utf8')) as {
  entries: { idx: number; tag: string }[];
};

/** One migration file, run as a script — `--> statement-breakpoint` is an SQL comment. */
async function run(client: Client, tag: string): Promise<void> {
  await client.executeMultiple(readFileSync(join(DRIZZLE, `${tag}.sql`), 'utf8'));
}

let db: Client;

const rows = async (sql: string) => (await db.execute(sql)).rows;
const json = (value: unknown) => JSON.parse(String(value)) as unknown;

beforeAll(async () => {
  db = createClient({ url: ':memory:' });
  const tags = journal.entries.sort((a, b) => a.idx - b.idx).map(entry => entry.tag);
  const index = tags.findIndex(tag => tag.startsWith('0008_'));
  expect(index).toBeGreaterThan(0);

  for (const tag of tags.slice(0, index)) await run(db, tag);

  // ONE ROW OF EACH SUBJECT, in the shape the retired columns held — plus a second project
  // that is empty where the first is full, and carries junk where a list belongs.
  await db.executeMultiple(`
    INSERT INTO projects (slug, types, status, scale, year, area, title_en, title_fa, blurb_en,
      blurb_fa, description_en, description_fa, location_en, location_fa, client_en, client_fa,
      credits)
    VALUES ('eyvan-residence', '["Residential","Interior Design"]', 'Under Construction',
      'Medium', 2016, '927.50 m²', 'Eyvan', 'ایوان', '', '', 'x', 'x', 'Iran St, Tehran',
      'تهران، جردن', 'Mr Shabestari', '',
      '[{"labelId":1,"valueEn":"Mohsen Eskandari","valueFa":"محسن اسکندری"}]');
    INSERT INTO projects (slug, types, status, scale, year, area, title_en, title_fa, blurb_en,
      blurb_fa, description_en, description_fa, location_en, location_fa, client_en, client_fa)
    VALUES ('bare', 'not json', '', 'Small', 0, '', 'Bare', 'خالی', '', '', '', '', ' ', '',
      '', '');
    INSERT INTO design_works (slug, category, year, status, title_en, title_fa, blurb_en,
      blurb_fa, client_en, client_fa, scope_en, scope_fa, materials_en, materials_fa,
      description_en, description_fa, team_en, team_fa, facts_en, facts_fa)
    VALUES ('brass-handle', 'Object', 2024, 'Completed', 'Brass Handle', 'دستگیره', '', '',
      'Private', 'خصوصی', 'Design', 'طراحی', '', '', '', '', '["Ada","Bijan"]',
      '["آدا","بیژن"]', '[]', '[]');
    INSERT INTO media (slug, type, year, title_en, title_fa, outlet_en, outlet_fa, blurb_en,
      blurb_fa, author_en, author_fa, excerpt_en, excerpt_fa, context_en, context_fa,
      facts_en, facts_fa)
    VALUES ('domus-2024', 'Publication', 2024, 'Domus', 'دوموس', 'Domus', 'دوموس', '', '',
      NULL, NULL, '', '', '', '', '[]', '[]');
  `);

  await run(db, tags[index]!);
}, 60_000);

/** The label id the migration gave one English label. */
async function labelId(english: string): Promise<number> {
  const [row] = await rows(`SELECT id FROM fact_labels WHERE label_en = '${english}'`);
  return Number(row?.id);
}

describe('migration 0008', () => {
  it('seeds the nine axes, every one required, with today’s URL keys', async () => {
    const axes = await rows(
      'SELECT subject, key, kind, required FROM filter_axes ORDER BY subject, sort_order',
    );
    expect(axes.map(axis => `${axis.subject}:${axis.key}:${axis.kind}`)).toEqual([
      'design:category:single',
      'design:status:single',
      'design:year:year',
      'media:type:single',
      'media:year:year',
      'project:type:multi',
      'project:status:single',
      'project:scale:single',
      'project:year:year',
    ]);
    expect(axes.every(axis => Number(axis.required) === 1)).toBe(true);
  });

  it('seeds the fixed fields’ and the credits’ labels beside Lead Architect', async () => {
    const labels = (await rows('SELECT label_en, label_fa FROM fact_labels')).map(
      row => `${row.label_en}/${row.label_fa}`,
    );
    expect(labels).toEqual(
      expect.arrayContaining([
        'Lead Architect/معمار ارشد',
        'Location/موقعیت',
        'Area/مساحت',
        'Client/کارفرما',
        'Design Team/تیم طراحی',
        'Construction Developer/ساخت',
        'Structure/سازه',
      ]),
    );
    expect(labels).toHaveLength(14);
  });

  it('backfills a project’s filters from its retired columns', async () => {
    const [eyvan] = await rows("SELECT filters FROM projects WHERE slug = 'eyvan-residence'");
    expect(json(eyvan?.filters)).toEqual({
      type: ['Residential', 'Interior Design'],
      status: ['Under Construction'],
      scale: ['Medium'],
      year: ['2016'],
    });
    // Empty status, year 0 and junk types read as NO value — never `[""]`, never a crash.
    const [bare] = await rows("SELECT filters FROM projects WHERE slug = 'bare'");
    expect(json(bare?.filters)).toEqual({ type: [], status: [], scale: ['Small'], year: [] });
  });

  it('PREPENDS location, area and client to the fact rows, before the existing ones', async () => {
    const [eyvan] = await rows("SELECT credits FROM projects WHERE slug = 'eyvan-residence'");
    expect(json(eyvan?.credits)).toEqual([
      { labelId: await labelId('Location'), valueEn: 'Iran St, Tehran', valueFa: 'تهران، جردن' },
      // One column: the Persian side is the same string with Persian digits.
      { labelId: await labelId('Area'), valueEn: '927.50 m²', valueFa: '۹۲۷.۵۰ m²' },
      // One side empty is kept (D1).
      { labelId: await labelId('Client'), valueEn: 'Mr Shabestari', valueFa: '' },
      { labelId: 1, valueEn: 'Mohsen Eskandari', valueFa: 'محسن اسکندری' },
    ]);
  });

  it('skips a fixed field empty on BOTH sides — whitespace counts as empty', async () => {
    const [bare] = await rows("SELECT credits FROM projects WHERE slug = 'bare'");
    expect(json(bare?.credits)).toEqual([]);
  });

  it('moves a design work’s client, scope, materials and team, the team joined per locale', async () => {
    const [work] = await rows('SELECT filters, credits FROM design_works');
    expect(json(work?.filters)).toEqual({
      category: ['Object'],
      status: ['Completed'],
      year: ['2024'],
    });
    expect(json(work?.credits)).toEqual([
      { labelId: await labelId('Client'), valueEn: 'Private', valueFa: 'خصوصی' },
      { labelId: await labelId('Scope'), valueEn: 'Design', valueFa: 'طراحی' },
      { labelId: await labelId('Design Team'), valueEn: 'Ada, Bijan', valueFa: 'آدا، بیژن' },
    ]);
  });

  it('moves a media entry’s outlet, and no author row for a NULL author', async () => {
    const [entry] = await rows('SELECT filters, credits FROM media');
    expect(json(entry?.filters)).toEqual({ type: ['Publication'], year: ['2024'] });
    expect(json(entry?.credits)).toEqual([
      { labelId: await labelId('Outlet'), valueEn: 'Domus', valueFa: 'دوموس' },
    ]);
  });

  it('keeps every row and every retired column, with what it held (D3)', async () => {
    const [eyvan] = await rows(
      "SELECT types, status, year, area, location_en, client_en FROM projects WHERE slug = 'eyvan-residence'",
    );
    expect(eyvan).toMatchObject({
      types: '["Residential","Interior Design"]',
      status: 'Under Construction',
      year: 2016,
      area: '927.50 m²',
      location_en: 'Iran St, Tehran',
      client_en: 'Mr Shabestari',
    });
    expect((await rows('SELECT count(*) AS n FROM projects'))[0]?.n).toBe(2);
  });

  it('gives the retired columns a default, so an insert that no longer names them succeeds', async () => {
    await db.execute(`INSERT INTO projects (slug, title_en, title_fa, blurb_en, blurb_fa,
      description_en, description_fa, filters) VALUES ('new', 'New', 'نو', '', '', '', '', '{}')`);
    const [created] = await rows("SELECT types, status, year FROM projects WHERE slug = 'new'");
    expect(created).toMatchObject({ types: '[]', status: '', year: 0 });
  });

  it('keeps the identity index of the table it creates', async () => {
    const indexes = (await rows("SELECT name FROM sqlite_master WHERE type = 'index'")).map(
      row => row.name,
    );
    expect(indexes).toContain('filter_axes_identity_unique');
    await expect(
      db.execute(
        "INSERT INTO filter_axes (subject, key, label_en, label_fa, kind) VALUES ('project', 'type', 'x', 'x', 'multi')",
      ),
    ).rejects.toThrow();
  });
});
