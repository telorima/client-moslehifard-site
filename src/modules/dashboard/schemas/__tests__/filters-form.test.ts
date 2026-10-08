// @vitest-environment node
/**
 * The record forms' Filters section (prompt 24): where each axis's control binds, which axes
 * the form shows, the values it opens with, and the browser's half of the filter check.
 */
import { describe, expect, it } from 'vitest';
import { z } from 'zod';
import type { FilterAxisRow } from '@/common/schemas/filter-axis';
import {
  filterFieldName,
  formAxes,
  newFilterFormValues,
  requireFilters,
  toFilterFormValues,
} from '../filters-form';

const axis = (over: Partial<FilterAxisRow>): FilterAxisRow => ({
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

const AXES = [
  axis({ key: 'type', kind: 'multi' }),
  axis({ key: 'status', kind: 'single', labelEn: 'Status' }),
  axis({ key: 'year', kind: 'year', labelEn: 'Year' }),
  axis({ key: 'region', kind: 'single', labelEn: 'Region', required: false }),
  axis({ key: 'era', kind: 'single', labelEn: 'Era', visible: false }),
];

describe('filterFieldName', () => {
  it('binds a multi axis to its list and a single or year axis to its first item', () => {
    expect(filterFieldName({ key: 'type', kind: 'multi' })).toBe('filters.type');
    expect(filterFieldName({ key: 'status', kind: 'single' })).toBe('filters.status.0');
    expect(filterFieldName({ key: 'year', kind: 'year' })).toBe('filters.year.0');
  });
});

describe('formAxes', () => {
  it('shows every visible axis, and a HIDDEN one only on a record that holds a value on it', () => {
    expect(formAxes(AXES, {}).map(a => a.key)).toEqual(['type', 'status', 'year', 'region']);
    expect(formAxes(AXES, { era: ['Qajar'] }).map(a => a.key)).toContain('era');
  });
});

describe('the values the form opens with', () => {
  it('carries an edited record’s values untouched, and gives every shown axis at least []', () => {
    const values = toFilterFormValues({ type: ['Villa'], era: ['Qajar'], gone: ['x'] }, AXES);
    expect(values).toEqual({ type: ['Villa'], era: ['Qajar'], status: [], year: [], region: [] });
    // A key no axis has is not carried: it could never be fixed, only refused.
    expect(values).not.toHaveProperty('gone');
  });

  it('pre-fills only a REQUIRED single axis and a required year on a new record', () => {
    const values = newFilterFormValues(AXES, key => (key === 'status' ? 'Completed' : 'x'));
    expect(values.status).toEqual(['Completed']);
    expect(values.year).toEqual([String(new Date().getFullYear())]);
    // Multi axes and optional ones open empty: nothing is set that nobody chose.
    expect(values.type).toEqual([]);
    expect(values.region).toEqual([]);
    expect(values).not.toHaveProperty('era');
  });
});

describe('requireFilters', () => {
  const schema = z
    .object({ filters: z.record(z.string(), z.array(z.string())) })
    .superRefine(requireFilters(AXES, a => a.labelEn));
  const paths = (filters: Record<string, string[]>) => {
    const result = schema.safeParse({ filters });
    return result.success ? [] : result.error.issues.map(issue => issue.path.join('.'));
  };

  it('refuses a visible REQUIRED axis left empty, on the control that shows it', () => {
    expect(paths({ type: [], status: [''], year: ['2021'] })).toEqual([
      'filters.type',
      'filters.status.0',
    ]);
  });

  it('refuses a year that is not one, and accepts an optional axis left empty', () => {
    expect(paths({ type: ['Villa'], status: ['Completed'], year: ['3000'] })).toEqual([
      'filters.year.0',
    ]);
    expect(paths({ type: ['Villa'], status: ['Completed'], year: ['2021'], region: [] })).toEqual(
      [],
    );
  });

  it('never requires a HIDDEN axis', () => {
    expect(paths({ type: ['Villa'], status: ['Completed'], year: ['2021'], era: [] })).toEqual([]);
  });
});
