// src/modules/design/components/DesignScreen.tsx
/**
 * The design index: the filter rail beside the grid of works.
 *
 * A Server Component in full. The only JavaScript it ships is `CardReveal`, which adds
 * one class — the cards, the filter links and the counts are all in the HTML the server
 * wrote.
 *
 * Filtering happens HERE, before the response: the legacy panel rendered all nine cards
 * and hid the non-matching ones with `.is-out` (`legacy/js/ui/panel.js:643`). There is no
 * reason to ship what you are about to hide, and no reason for a filter to cost a
 * round-trip through the browser.
 *
 * ─── ONE GROUP PER AXIS SINCE PROMPT 24 ───────────────────────────────────────────
 * The rail was one category group (`FacetRail`); the axes are rows of `filter_axes` now, so it
 * is `FilterRail` with a group per visible axis — category, status and year as seeded (D5).
 * The URL keeps its old parameter: the category axis's key is `category`, so every
 * `?category=…` link that exists still filters.
 */
import { CardReveal, FilterRail } from '@/common/components/collection';
import type { Dictionary } from '@/common/i18n';
import type { DesignWorkSummary } from '@/common/schemas/design-work';
import type { FilterTaxonomy } from '@/common/schemas/filter-axis';
import { filterRecords, type FilterSelection } from '@/common/utils/filters';
import { DesignCard } from './DesignCard';

const GRID_ID = 'design-grid';

export interface DesignScreenProps {
  works: readonly DesignWorkSummary[];
  /** The rail's groups and the axes, from `getDesignWorkFilters()`. */
  taxonomy: FilterTaxonomy;
  selection: FilterSelection;
  basePath: string;
  dictionary: Dictionary;
}

export function DesignScreen({
  works,
  taxonomy,
  selection,
  basePath,
  dictionary,
}: DesignScreenProps) {
  const { t, num } = dictionary;
  const shown = filterRecords(works, selection, taxonomy.axes);

  return (
    <div className="route" id="main">
      <FilterRail
        taxonomy={taxonomy}
        selection={selection}
        records={works}
        countLabel={`${num(shown.length)} ${t('ui.worksCount')}`}
        basePath={basePath}
        dictionary={dictionary}
      />

      <div className="route__main">
        <div className="grid--tiles grid" id={GRID_ID}>
          {shown.map(work => (
            <DesignCard key={work.slug} work={work} dictionary={dictionary} />
          ))}
        </div>

        {shown.length === 0 && <p className="empty">{t('filter.nothing')}</p>}

        <CardReveal gridId={GRID_ID} />
      </div>
    </div>
  );
}
