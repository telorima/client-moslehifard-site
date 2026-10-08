// @vitest-environment node
/**
 * The axis-driven filter helpers (prompt 24) — what the projects, design and media indexes
 * all filter with since the axes became rows. Pure, so pinned in milliseconds.
 *
 * The rules that fail SILENTLY are the ones worth it: a `multi` axis matched with equality
 * still returns rows, just never the ones carrying two values; a URL built in click order is
 * two URLs for one view; a hidden axis dropped from the parse is a shared link that stops
 * filtering.
 */
import { describe, expect, it } from 'vitest';
import type { FilterAxisRow, FilterAxisSpec } from '@/common/schemas/filter-axis';
import type { TaxonomyTermRow } from '@/common/schemas/taxonomy';
import {
  buildFilterTaxonomy,
  filterRecords,
  hasAnyFilter,
  optionCount,
  parseFilterSelection,
  resolveFilterFacts,
  sortByYearAxis,
  toggleFilterHref,
} from '../filters';

const AXES: FilterAxisSpec[] = [
  { key: 'type', kind: 'multi' },
  { key: 'status', kind: 'single' },
  { key: 'year', kind: 'year' },
];

const record = (slug: string, filters: Record<string, string[]>, sortOrder = 0) => ({
  slug,
  filters,
  sortOrder,
});

const RECORDS = [
  record('qeytarieh', {
    type: ['Residential', 'Interior Design'],
    status: ['Completed'],
    year: ['2021'],
  }),
  record('niavaran', { type: ['Office'], status: ['Concept'], year: ['2019'] }),
  record('darband', { type: ['Villa', 'Residential'], status: ['Completed'], year: ['2023'] }),
];

const row = (over: Partial<FilterAxisRow>): FilterAxisRow => ({
  id: 1,
  subject: 'project',
  key: 'type',
  labelEn: 'Type',
  labelFa: 'نوع',
  kind: 'multi',
  required: true,
  sortOrder: 0,
  visible: true,
  createdAt: new Date(),
  updatedAt: new Date(),
  ...over,
});

const term = (axis: string, value: string, labelFa: string, visible = true): TaxonomyTermRow => ({
  id: 1,
  subject: 'project',
  axis,
  value,
  labelEn: value,
  labelFa,
  sortOrder: 0,
  visible,
  createdAt: new Date(),
  updatedAt: new Date(),
});

describe('matching', () => {
  it('matches a MULTI axis with includes, so a record with two values is not dropped', () => {
    const shown = filterRecords(RECORDS, { type: 'Residential' }, AXES);
    expect(shown.map(r => r.slug)).toEqual(['qeytarieh', 'darband']);
  });

  it('matches a SINGLE and a YEAR axis with equality, and combines axes', () => {
    expect(filterRecords(RECORDS, { status: 'Completed', year: '2023' }, AXES)).toHaveLength(1);
  });

  it('ignores a selection on a key no axis has', () => {
    expect(filterRecords(RECORDS, { colour: 'red' }, AXES)).toHaveLength(3);
  });
});

describe('the URL', () => {
  it('reads every axis’s key — a hidden one too — and ignores anything else', () => {
    const selection = parseFilterSelection(
      { type: ['Villa', 'Office'], status: '  ', region: 'north', sort: 'x' },
      [...AXES, { key: 'region', kind: 'single' }],
    );
    expect(selection).toEqual({ type: 'Villa', region: 'north' });
  });

  it('writes the selection in AXIS order, whatever order it was clicked in', () => {
    const href = toggleFilterHref('/en/projects', { year: '2021' }, 'type', 'Villa', AXES);
    expect(href).toBe('/en/projects?type=Villa&year=2021');
  });

  it('clears an option by selecting it again, down to the bare path', () => {
    expect(toggleFilterHref('/en/projects', { type: 'Villa' }, 'type', 'Villa', AXES)).toBe(
      '/en/projects',
    );
    expect(hasAnyFilter({})).toBe(false);
  });

  it('counts an option with its OWN axis set aside', () => {
    // With `Office` selected, "Residential" still counts the two residential records.
    expect(optionCount(RECORDS, { type: 'Office' }, 'type', 'Residential', AXES)).toBe(2);
    expect(optionCount(RECORDS, { status: 'Concept' }, 'type', 'Residential', AXES)).toBe(0);
  });
});

describe('buildFilterTaxonomy', () => {
  const axes = [
    row({ key: 'type', kind: 'multi', sortOrder: 0 }),
    row({ key: 'status', kind: 'single', labelEn: 'Status', labelFa: 'وضعیت', sortOrder: 1 }),
    row({ key: 'year', kind: 'year', labelEn: 'Year', labelFa: 'سال', sortOrder: 2 }),
    row({ key: 'region', kind: 'single', labelEn: 'Region', visible: false, sortOrder: 3 }),
  ];
  const terms = [
    term('type', 'Residential', 'مسکونی'),
    term('type', 'Villa', 'ویلا', false),
    term('status', 'Completed', 'ساخته‌شده'),
  ];
  const catalog = (key: string, value: string) => `catalog:${key}:${value}`;

  it('makes one group per VISIBLE axis, in axis order, and lists every axis for the URL', () => {
    const taxonomy = buildFilterTaxonomy(axes, terms, RECORDS, 'en', catalog);
    expect(taxonomy.groups.map(group => group.key)).toEqual(['type', 'status', 'year']);
    expect(taxonomy.axes.map(axis => axis.key)).toEqual(['type', 'status', 'year', 'region']);
  });

  it('keeps the three-way rule on a term axis, and falls back term -> catalog -> raw', () => {
    const [type, status] = buildFilterTaxonomy(axes, terms, RECORDS, 'fa', catalog).groups;
    // Residential: a visible term, labelled. Villa: HIDDEN, not offered. Office and Interior
    // Design: undeclared, appended through the catalog so their records stay reachable.
    expect(type?.options).toEqual([
      { value: 'Residential', label: 'مسکونی' },
      { value: 'Interior Design', label: 'catalog:type:Interior Design' },
      { value: 'Office', label: 'catalog:type:Office' },
    ]);
    expect(type?.label).toBe('نوع');
    expect(status?.options.map(option => option.value)).toEqual(['Completed', 'Concept']);
  });

  it('derives a year axis’s options from the records, newest first', () => {
    const year = buildFilterTaxonomy(axes, terms, RECORDS, 'en', catalog).groups[2];
    expect(year?.options.map(option => option.value)).toEqual(['2023', '2021', '2019']);
  });
});

describe('resolveFilterFacts', () => {
  const axes = [
    row({ key: 'type', kind: 'multi' }),
    row({ key: 'year', kind: 'year', labelEn: 'Year', labelFa: 'سال' }),
    row({ key: 'region', kind: 'single', labelEn: 'Region', visible: false }),
  ];

  it('gives one row per VISIBLE axis the record holds, in axis order, values labelled', () => {
    const facts = resolveFilterFacts(
      { year: ['2021'], type: ['Residential', 'Villa'], region: ['north'] },
      axes,
      // A HIDDEN term still labels its value: hiding is a rail decision, not a word removed.
      [term('type', 'Residential', 'مسکونی'), term('type', 'Villa', 'ویلا', false)],
      'fa',
      (_key, value) => value,
    );
    expect(facts).toEqual([
      { key: 'type', label: 'نوع', kind: 'multi', values: ['مسکونی', 'ویلا'] },
      { key: 'year', label: 'سال', kind: 'year', values: ['2021'] },
    ]);
  });

  it('prints no row for an axis the record holds nothing on', () => {
    expect(resolveFilterFacts({}, axes, [], 'en', (_k, v) => v)).toEqual([]);
  });
});

describe('sortByYearAxis', () => {
  it('orders newest year first, then sortOrder; a record with no year goes last', () => {
    const sorted = sortByYearAxis(
      [
        record('old', { year: ['2016'] }, -50),
        record('none', {}, -99),
        record('new-b', { year: ['2026'] }, 30),
        record('new-a', { year: ['2026'] }, 20),
      ],
      AXES,
    );
    expect(sorted.map(r => r.slug)).toEqual(['new-a', 'new-b', 'old', 'none']);
  });

  it('falls back to sortOrder alone for a subject with no year axis', () => {
    const sorted = sortByYearAxis(
      [record('b', { year: ['2026'] }, 2), record('a', { year: ['2016'] }, 1)],
      [{ key: 'type', kind: 'multi' }],
    );
    expect(sorted.map(r => r.slug)).toEqual(['a', 'b']);
  });
});
