// src/modules/dashboard/components/FilterColumns.tsx
/**
 * The AXIS columns of the dashboard's project, design and media lists (prompt 24) — one per
 * visible axis, in axis order, replacing the fixed Year / Status / Types (projects), Category /
 * Status / Year (design) and Type / Year (media) columns that read retired columns.
 *
 * One function for the three lists, because the three switches over the kind would be the same
 * switch. The cells are what the fixed ones were: a `single` axis's term label (the canonical
 * value on an English screen, the Persian label on a Persian one — `termLabel`), a `multi`
 * axis's labels joined, a year's digits. A `single` or `year` column is sortable and keeps the
 * axis KEY as its column key, so `?sort=year` still sorts; a `multi` column is not — a record
 * carries several values and there is no one to order by.
 */
import type { FilterAxisRow } from '@/common/schemas/filter-axis';
import type { RecordFilters } from '@/common/schemas/filters';
import type { TaxonomyTermRow } from '@/common/schemas/taxonomy';
import { termLabel } from '../lib/taxonomy-options';
import type { DashboardIntl } from '../i18n/translate';
import type { RecordTableColumn } from './RecordTable';

export function filterColumns<Row extends { filters: RecordFilters }>(
  axes: readonly FilterAxisRow[],
  terms: readonly TaxonomyTermRow[],
  intl: DashboardIntl,
): RecordTableColumn<Row>[] {
  const { isRTL, num, list } = intl;
  return axes
    .filter(axis => axis.visible)
    .map((axis): RecordTableColumn<Row> => {
      const header = (isRTL && axis.labelFa.trim()) || axis.labelEn;
      const values = (row: Row) => row.filters[axis.key] ?? [];

      if (axis.kind === 'year') {
        return {
          key: axis.key,
          header,
          align: 'end',
          sortValue: row => Number(values(row)[0] ?? 0),
          cell: row => <span className="text-fs-xs text-t-md">{num(values(row)[0] ?? '')}</span>,
        };
      }

      if (axis.kind === 'multi') {
        return {
          key: axis.key,
          header,
          cell: row => (
            <span className="text-fs-xs text-t-lo">
              {list(values(row).map(value => termLabel(terms, axis.key, value, intl)))}
            </span>
          ),
        };
      }

      return {
        key: axis.key,
        header,
        sortValue: row => values(row)[0] ?? '',
        cell: row => (
          <span className="text-fs-xs tracking-tight-kavan text-t-md uppercase">
            {termLabel(terms, axis.key, values(row)[0] ?? '', intl)}
          </span>
        ),
      };
    });
}
