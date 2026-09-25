// src/modules/dashboard/components/MediaListScreen.tsx
/**
 * The media list: fourteen rows, sortable, reorderable. See `DesignWorkListScreen` for why
 * there is no search or filter rail at this size.
 */
import Link from 'next/link';
import type { MediaRow } from '@/common/schemas/media';
import type { FilterAxisRow } from '@/common/schemas/filter-axis';
import type { TaxonomyTermRow } from '@/common/schemas/taxonomy';
import type { TaxonomyUsage } from '@/common/services/taxonomy-service';
import type { FilterAxisUsage } from '@/common/services/filter-axis-service';
import { Button } from '@/common/components/ds';
import {
  parseSortState,
  sortRows,
  RecordTable,
  type RecordTableColumn,
  type SortState,
} from './RecordTable';
import { moveMediaAction } from '../actions/media-actions';
import { MediaRowActions } from './MediaRowActions';
import { TaxonomyEditor } from './TaxonomyEditor';
import { filterColumns } from './FilterColumns';
import type { DashboardIntl } from '../i18n/translate';

const LIST_PATH = '/dashboard/media';

export interface MediaListScreenProps {
  rows: readonly MediaRow[];
  searchParams: Record<string, string | string[] | undefined>;
  /** Every axis of this subject (prompt 24): the editor's and the columns'. */
  axes: readonly FilterAxisRow[];
  /** Every taxonomy term for this subject, for the editor above the list. */
  terms: readonly TaxonomyTermRow[];
  /** How many records use each value, per axis. */
  usage: TaxonomyUsage;
  /** How many records carry any value, per axis. */
  axisUsage: FilterAxisUsage;
  intl: DashboardIntl;
}

export function MediaListScreen({
  rows,
  searchParams,
  axes,
  terms,
  usage,
  axisUsage,
  intl,
}: MediaListScreenProps) {
  const { tr } = intl;
  const columns = buildColumns(intl, axes, terms);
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
          <h1 className="text-fs-xl tracking-tight-kavan text-t-hi uppercase">{tr('Media')}</h1>
          <p className="text-fs-xs tracking-mid-kavan text-t-lo uppercase">
            media · {tr('publications, awards, lectures and exhibitions')}
          </p>
        </div>
        <Button asChild>
          <Link href={`${LIST_PATH}/new`}>{tr('New media entry')}</Link>
        </Button>
      </header>

      {/* The term editor, above the list and collapsed — see `ProjectListScreen`. */}
      <TaxonomyEditor
        subject="media"
        axes={axes}
        terms={terms}
        usage={usage}
        axisUsage={axisUsage}
      />

      <RecordTable
        columns={columns}
        rows={ordered}
        rowKey={row => String(row.id)}
        sort={sort}
        sortHref={sortHref}
        reorder={{
          itemId: row => row.id,
          itemName: row => (row.titleEn.trim() === '' ? row.slug : row.titleEn),
          itemNoun: tr('media entry'),
          action: moveMediaAction,
          contextId: 'media-order',
          disabledReason: reorderDisabledReason,
        }}
        caption={tr('Media entries, with their taxonomy and collection position')}
        empty={tr('No media entries yet. Seed the database, or create one.')}
      />
    </div>
  );
}

function buildColumns(
  intl: DashboardIntl,
  axes: readonly FilterAxisRow[],
  terms: readonly TaxonomyTermRow[],
): RecordTableColumn<MediaRow>[] {
  const { tr, isRTL } = intl;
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
    // One column per visible axis, in axis order (prompt 24) — see `filterColumns`.
    ...filterColumns<MediaRow>(axes, terms, intl),
    {
      key: 'project',
      header: tr('Project'),
      cell: row => <span className="font-mono text-fs-xs text-t-lo">{row.projectSlug ?? '—'}</span>,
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
        <MediaRowActions
          id={row.id}
          slug={row.slug}
          title={row.titleEn}
          editHref={`${LIST_PATH}/${row.slug}`}
        />
      ),
    },
  ];
}
