// src/modules/dashboard/components/DesignWorkListScreen.tsx
/**
 * The design-work list: nine rows, sortable, reorderable.
 *
 * ─── NO SEARCH OR FILTER RAIL, AND THAT IS A SCOPE DECISION NOT AN OMISSION ────────
 * `ProjectListScreen` filters and searches 76 rows across four taxonomy axes because a
 * seventy-six-row table is genuinely hard to scan. Nine rows are not — `AGENTS.md` records
 * the archive sizes this dashboard was built for, and a filter rail over nine records adds
 * a control surface with nothing to control. The sortable header and the reorder arrows
 * `RecordTable` already provides are the whole list experience this table needs.
 */
import Link from 'next/link';
import type { DesignWorkRow } from '@/common/schemas/design-work';
import type { TaxonomyTermRow } from '@/common/schemas/taxonomy';
import type { TaxonomyUsage } from '@/common/services/taxonomy-service';
import { Button } from '@/common/components/ds';
import {
  parseSortState,
  sortRows,
  RecordTable,
  type RecordTableColumn,
  type SortState,
} from './RecordTable';
import { moveDesignWorkAction } from '../actions/design-work-actions';
import { DesignWorkRowActions } from './DesignWorkRowActions';
import { TaxonomyEditor } from './TaxonomyEditor';
import type { DashboardIntl } from '../i18n/translate';
import { termLabel } from '../lib/taxonomy-options';

const LIST_PATH = '/dashboard/design';

export interface DesignWorkListScreenProps {
  rows: readonly DesignWorkRow[];
  searchParams: Record<string, string | string[] | undefined>;
  /** Every taxonomy term for this subject, for the editor above the list. */
  terms: readonly TaxonomyTermRow[];
  /** How many records use each value, per axis. */
  usage: TaxonomyUsage;
  intl: DashboardIntl;
}

export function DesignWorkListScreen({
  rows,
  searchParams,
  terms,
  usage,
  intl,
}: DesignWorkListScreenProps) {
  const { tr } = intl;
  const columns = buildColumns(intl, terms);
  const sort = parseSortState(
    columns,
    typeof searchParams.sort === 'string' ? searchParams.sort : undefined,
    typeof searchParams.dir === 'string' ? searchParams.dir : undefined,
  );
  const ordered = sortRows(rows, columns, sort);

  /**
   * Dragging expresses "this row now follows that one" in `sort_order`, a position a
   * column-sorted table does not display — so it is disabled here, with the reason shown
   * rather than silently ignored. Same rule as `ProjectListScreen`.
   */
  const reorderDisabledReason = sort.key
    ? tr(
        'Clear the column sort to reorder. Dragging only means something in the collection’s own order.',
      )
    : undefined;

  const sortHref = (next: SortState) => {
    const params = new URLSearchParams();
    if (next.key) {
      params.set('sort', next.key);
      if (next.direction === 'desc') params.set('dir', 'desc');
    }
    const search = params.toString();
    return search === '' ? LIST_PATH : `${LIST_PATH}?${search}`;
  };

  return (
    <div className="flex flex-col gap-8">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div className="flex flex-col gap-1">
          <h1 className="text-fs-xl tracking-tight-kavan text-t-hi uppercase">{tr('Design')}</h1>
          <p className="text-fs-xs tracking-mid-kavan text-t-lo uppercase">
            design-works · {tr('objects, marks and details')}
          </p>
        </div>
        <Button asChild>
          <Link href={`${LIST_PATH}/new`}>{tr('New design work')}</Link>
        </Button>
      </header>

      {/* The term editor, above the list and collapsed — see `ProjectListScreen`. */}
      <TaxonomyEditor subject="design" terms={terms} usage={usage} />

      <RecordTable
        columns={columns}
        rows={ordered}
        rowKey={row => String(row.id)}
        sort={sort}
        sortHref={sortHref}
        reorder={{
          itemId: row => row.id,
          itemName: row => (row.titleEn.trim() === '' ? row.slug : row.titleEn),
          itemNoun: tr('design work'),
          action: moveDesignWorkAction,
          contextId: 'design-work-order',
          disabledReason: reorderDisabledReason,
        }}
        caption={tr('Design works, with their taxonomy and collection position')}
        empty={tr('No design works yet. Seed the database, or create one.')}
      />
    </div>
  );
}

function buildColumns(
  intl: DashboardIntl,
  terms: readonly TaxonomyTermRow[],
): RecordTableColumn<DesignWorkRow>[] {
  const { tr, isRTL, num } = intl;
  return [
    {
      key: 'title',
      header: tr('Title'),
      sortValue: row => row.titleEn,
      cell: row => (
        <div className="flex flex-col gap-0.5">
          <Link
            href={`${LIST_PATH}/${row.slug}`}
            className="text-fs-sm tracking-flat-kavan text-t-hi transition-colors duration-[var(--d-xs)] ease-out-kavan hover:text-a-1"
          >
            {(isRTL ? row.titleFa : row.titleEn) || row.slug}
          </Link>
          <span
            dir={isRTL ? 'ltr' : 'rtl'}
            lang={isRTL ? 'en' : 'fa'}
            className="text-fs-xs text-t-lo"
          >
            {isRTL ? row.titleEn : row.titleFa}
          </span>
        </div>
      ),
    },
    {
      key: 'slug',
      header: tr('Slug'),
      sortValue: row => row.slug,
      cell: row => (
        <span className="font-mono text-fs-xs tracking-flat-kavan text-t-lo">{row.slug}</span>
      ),
    },
    {
      key: 'category',
      header: tr('Category'),
      sortValue: row => row.category,
      cell: row => (
        <span className="text-fs-xs tracking-tight-kavan text-t-md uppercase">
          {termLabel(terms, 'category', row.category, intl)}
        </span>
      ),
    },
    {
      key: 'status',
      header: tr('Status'),
      sortValue: row => row.status,
      cell: row => (
        <span className="text-fs-xs text-t-md">{termLabel(terms, 'status', row.status, intl)}</span>
      ),
    },
    {
      key: 'year',
      header: tr('Year'),
      align: 'end',
      sortValue: row => row.year,
      cell: row => <span className="text-fs-xs text-t-md">{num(row.year)}</span>,
    },
    {
      key: 'order',
      header: tr('Order'),
      align: 'end',
      sortValue: row => row.sortOrder,
      cell: row => <span className="font-mono text-fs-xs text-t-xlo">{row.sortOrder}</span>,
    },
    {
      key: 'actions',
      header: <span className="sr-only">{tr('Actions')}</span>,
      align: 'end',
      cell: row => (
        <DesignWorkRowActions
          id={row.id}
          slug={row.slug}
          title={row.titleEn}
          editHref={`${LIST_PATH}/${row.slug}`}
        />
      ),
    },
  ];
}
