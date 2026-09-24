// @vitest-environment node
/**
 * THE `credits` COLUMN (prompt 21) TOLERATES THE ROWS THAT PREDATE IT — per table, by name.
 *
 * Migration 0005 added `credits` to `projects`, `design_works` and `media` with no default,
 * so every row that already existed holds NULL. That is the ban at the foot of AGENTS.md:
 * a JSON column whose read schema rejects NULL blanks its section with all four gate
 * commands green. An abstract test of `creditsColumn` would not catch one table declared
 * with the wrong leaf, so each table's own row schema is asserted here, the way
 * `image.test.ts` pins the gallery columns.
 *
 * And the resolution step: a row whose label is hidden or gone, or whose value is empty in
 * this locale, is DROPPED rather than printed blank.
 */
import { describe, expect, it } from 'vitest';
import { designWorkRowSchema } from '../design-work';
import { mediaRowSchema } from '../media';
import { projectRowSchema } from '../project';
import { creditsColumn, resolveCredits, toLocaleCredits } from '../credit';

const TABLES = {
  projects: projectRowSchema.shape.credits,
  design_works: designWorkRowSchema.shape.credits,
  media: mediaRowSchema.shape.credits,
};

const ROW = { labelId: 1, valueEn: 'Mansoureh Moslehi', valueFa: 'منصوره مصلحی' };

describe.each(Object.entries(TABLES))('%s.credits', (_table, column) => {
  it('reads NULL — every row that predates the column — as no rows, not a failed row', () => {
    expect(column.parse(null)).toEqual([]);
    expect(column.parse(undefined)).toEqual([]);
  });

  it('reads unparseable JSON and a non-array as no rows', () => {
    expect(column.parse('{not json')).toEqual([]);
    expect(column.parse('{"labelId":1}')).toEqual([]);
  });

  it('drops a malformed ITEM and keeps its siblings', () => {
    // Per item, deliberately more forgiving than `jsonArray`: one hand-edited row must not
    // take every credit on the page with it.
    const stored = JSON.stringify([
      ROW,
      { labelId: 'one', valueEn: 'x', valueFa: 'y' },
      { labelId: 2, valueEn: 'Only English' },
      null,
      { labelId: 3, valueEn: 'Studio', valueFa: 'استودیو' },
    ]);
    expect(column.parse(stored)).toEqual([
      ROW,
      { labelId: 3, valueEn: 'Studio', valueFa: 'استودیو' },
    ]);
  });

  it('reads a stored list back in order', () => {
    const second = { labelId: 2, valueEn: 'Arash', valueFa: 'آرش' };
    expect(column.parse(JSON.stringify([ROW, second]))).toEqual([ROW, second]);
  });
});

describe('resolving a row for a page', () => {
  const labels = [
    { id: 1, labelEn: 'Lead Architect', labelFa: 'معمار ارشد', visible: true },
    { id: 2, labelEn: 'Photographer', labelFa: 'عکاس', visible: false },
    { id: 3, labelEn: 'Structure', labelFa: 'سازه', visible: true },
  ];

  it('picks the value and the label in the page’s language, in the record’s order', () => {
    const rows = [{ labelId: 3, valueEn: 'Arup', valueFa: 'آروپ' }, ROW];
    expect(resolveCredits(toLocaleCredits('en', rows), labels, 'en')).toEqual([
      { label: 'Structure', value: 'Arup' },
      { label: 'Lead Architect', value: 'Mansoureh Moslehi' },
    ]);
    expect(resolveCredits(toLocaleCredits('fa', rows), labels, 'fa')).toEqual([
      { label: 'سازه', value: 'آروپ' },
      { label: 'معمار ارشد', value: 'منصوره مصلحی' },
    ]);
  });

  it('drops a row whose label is hidden, or no longer exists', () => {
    const rows = toLocaleCredits('en', [
      { labelId: 2, valueEn: 'Parham Taghioff', valueFa: 'پرهام تقی‌اف' },
      { labelId: 99, valueEn: 'Ghost', valueFa: 'شبح' },
      ROW,
    ]);
    expect(resolveCredits(rows, labels, 'en')).toEqual([
      { label: 'Lead Architect', value: 'Mansoureh Moslehi' },
    ]);
  });

  it('drops a row whose value is empty in THIS locale, and keeps it in the other', () => {
    const rows = [{ labelId: 1, valueEn: 'Mansoureh Moslehi', valueFa: '  ' }];
    expect(resolveCredits(toLocaleCredits('fa', rows), labels, 'fa')).toEqual([]);
    expect(resolveCredits(toLocaleCredits('en', rows), labels, 'en')).toHaveLength(1);
  });

  it('parses a column straight from its stored form through to rows', () => {
    const parsed = creditsColumn.parse(JSON.stringify([ROW]));
    expect(resolveCredits(toLocaleCredits('en', parsed), labels, 'en')).toEqual([
      { label: 'Lead Architect', value: 'Mansoureh Moslehi' },
    ]);
  });
});
