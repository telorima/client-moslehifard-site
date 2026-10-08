// @vitest-environment node
/**
 * THE `filters` COLUMN (prompt 24) TOLERATES EVERY ROW THAT PREDATES IT — per table, by name,
 * and per KEY.
 *
 * Migration 0008 added `filters` to `projects`, `design_works` and `media` with no default and
 * backfilled the rows it found; a row written since by a shell, or restored from an older
 * copy, can still hold NULL, junk, or a key whose value is not a list. That is the ban at the
 * foot of AGENTS.md — never add a column or a JSON key without tolerating its absence — and
 * an abstract test of `filtersColumn` would not catch one table declared with the wrong leaf,
 * so each table's own row schema is asserted here, the way `credit.test.ts` pins `credits`.
 */
import { describe, expect, it } from 'vitest';
import { designWorkRowSchema } from '../design-work';
import { mediaRowSchema } from '../media';
import { projectRowSchema } from '../project';

const TABLES = {
  projects: projectRowSchema.shape.filters,
  design_works: designWorkRowSchema.shape.filters,
  media: mediaRowSchema.shape.filters,
};

describe.each(Object.entries(TABLES))('%s.filters', (_table, column) => {
  it('reads NULL — a row the backfill never saw — as no values, not a failed row', () => {
    expect(column.parse(null)).toEqual({});
    expect(column.parse(undefined)).toEqual({});
  });

  it('reads unparseable JSON, an array and a scalar as no values', () => {
    expect(column.parse('{not json')).toEqual({});
    expect(column.parse('["Residential"]')).toEqual({});
    expect(column.parse('"Residential"')).toEqual({});
    expect(column.parse('7')).toEqual({});
  });

  it('drops a key whose value is not a list, and KEEPS its siblings', () => {
    // Per key: one hand-edited value must not take the record's other filters with it.
    const stored = JSON.stringify({
      type: ['Residential', 'Office'],
      status: 'Completed',
      scale: null,
      year: ['2021'],
    });
    expect(column.parse(stored)).toEqual({ type: ['Residential', 'Office'], year: ['2021'] });
  });

  it('drops a non-string item and an empty string, and an axis left with nothing', () => {
    const stored = JSON.stringify({
      type: ['Residential', 3, null, ''],
      status: [''],
      year: [2021],
    });
    expect(column.parse(stored)).toEqual({ type: ['Residential'] });
  });

  it('reads a key it has never heard of — an axis the owner added — as it is', () => {
    // A missing key is "no value"; an unfamiliar one is simply carried. Which keys are axes is
    // the write path's question (`filterIssues`), never the read's.
    expect(column.parse('{"region":["north"]}')).toEqual({ region: ['north'] });
    expect(column.parse('{}')).toEqual({});
  });
});
