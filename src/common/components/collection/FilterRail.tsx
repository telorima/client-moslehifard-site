// src/common/components/collection/FilterRail.tsx
/**
 * THE filter rail — one group per visible axis, groups of links, and no client JavaScript.
 *
 * PROMOTED IN PROMPT 24 out of `modules/projects/components/ProjectFilterRail.tsx`, and it
 * replaced `FacetRail` (design, media). The axes became rows of `filter_axes`, so every index
 * has as many groups as the owner made — design and media gained their status and year groups
 * (AGENTS.md, prompt 24, D5) — and all three render the SAME markup from the same data. The
 * markup and the CSS are the projects rail's, unchanged: `.fgroup` `<details>`, `.fopt`
 * links, `.fopt__n` counts, the `.frow-clear` link, all inside `RailDrawer`.
 *
 * Every option is a `<Link>` whose href is this view plus or minus one selection, so
 * selecting one is a navigation the server answers with the filtered grid already rendered:
 * the URL is the state, the Back button walks the filter history, and the view is linkable.
 * The count beside an option excludes its own axis (`legacy/js/ui/panel.js:715`).
 *
 * The FIRST group is open and the rest are closed — `syncRailDefault` at
 * `legacy/js/ui/panel.js:74`, as the projects rail always had it. A group with no option (an
 * axis nothing uses yet) is not rendered: an empty group is a heading over nothing.
 *
 * A Server Component; `RailDrawer` is the one `'use client'` leaf, and it is a leaf.
 */
import Link from 'next/link';
import type { Dictionary } from '@/common/i18n';
import type { RecordFilters } from '@/common/schemas/filters';
import type { FilterTaxonomy } from '@/common/schemas/filter-axis';
import {
  hasAnyFilter,
  optionCount,
  toggleFilterHref,
  type FilterSelection,
} from '@/common/utils/filters';
import { RailDrawer } from './RailDrawer';

export interface FilterRailProps {
  /** The groups and the axes, from the subject's `get…Filters()`. Labels already resolved. */
  taxonomy: FilterTaxonomy;
  selection: FilterSelection;
  /** Every record, unfiltered — the counts are computed against the whole collection. */
  records: readonly { filters: RecordFilters }[];
  /** How many records the current selection leaves, and the noun for them. */
  countLabel: string;
  /** The route without a query string. */
  basePath: string;
  dictionary: Dictionary;
}

export function FilterRail({
  taxonomy,
  selection,
  records,
  countLabel,
  basePath,
  dictionary,
}: FilterRailProps) {
  const { t, num } = dictionary;
  const groups = taxonomy.groups.filter(group => group.options.length > 0);

  return (
    <RailDrawer
      countLabel={countLabel}
      filterLabel={t('ui.filter')}
      closeLabel={t('ui.close')}
      hasActiveFilter={hasAnyFilter(selection)}
    >
      {groups.map((group, index) => (
        <details className="fgroup" key={group.key} data-group={group.key} open={index === 0}>
          <summary className="fgroup__head">
            <span>{group.label}</span>
            <svg className="fgroup__caret" viewBox="0 0 8 8" aria-hidden="true">
              <line x1="0" y1="4" x2="8" y2="4" />
              <line x1="4" y1="0" x2="4" y2="8" />
            </svg>
          </summary>
          <div className="fgroup__body">
            <ul className="fgroup__list">
              {group.options.map(option => {
                const selected = selection[group.key] === option.value;
                return (
                  <li key={option.value}>
                    <Link
                      className="fopt magnet"
                      href={toggleFilterHref(
                        basePath,
                        selection,
                        group.key,
                        option.value,
                        taxonomy.axes,
                      )}
                      aria-current={selected ? 'true' : undefined}
                      // Filtering swaps content inside the current view; jumping to the
                      // top would lose the reader's place in the grid.
                      scroll={false}
                    >
                      {/* A term's label arrives resolved (term -> catalog -> raw). A year is a
                          value, not vocabulary, so it is digit-shaped rather than looked up. */}
                      <span>{group.kind === 'year' ? num(option.value) : option.label}</span>
                      <span className="fopt__n">
                        {num(
                          optionCount(records, selection, group.key, option.value, taxonomy.axes),
                        )}
                      </span>
                    </Link>
                  </li>
                );
              })}
            </ul>
          </div>
        </details>
      ))}

      {/* Only rendered when there is something to clear: a permanently visible "Clear all"
          that does nothing is a control that teaches the reader to ignore controls. */}
      {hasAnyFilter(selection) && (
        <Link className="frow-clear magnet" href={basePath} scroll={false}>
          {t('ui.clearAll')}
        </Link>
      )}
    </RailDrawer>
  );
}
