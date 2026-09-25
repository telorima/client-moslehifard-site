// src/modules/media/components/MediaScreen.tsx
/**
 * The media index: the filter rail beside the entries.
 *
 * A Server Component in full, filtered on the server, with `CardReveal` as its only
 * client JavaScript — the same shape as the projects and design lists.
 *
 * ─── IT NO LONGER TAKES THE PROJECT ARCHIVE (prompt 14) ──────────────────────────
 * It used to, and that was not incidental: every card's DRAWING was seeded from the
 * building the piece was about, and choosing a generator needed that project's types
 * (`legacy/js/ui/panel.js:264`), so this screen read all 76 projects to render 14 cards.
 * Prompt 14 removed the generated fallback for records, and the second read went with it.
 *
 * ─── ONE GROUP PER AXIS SINCE PROMPT 24 ───────────────────────────────────────────
 * The rail was one kind group (`FacetRail`); it is `FilterRail` with a group per visible axis
 * — the kind and the year as seeded (D5). The kind axis's key is still `type`, so every
 * `?type=…` link that exists still filters.
 */
import { CardReveal, FilterRail } from '@/common/components/collection';
import type { Dictionary } from '@/common/i18n';
import type { FilterTaxonomy } from '@/common/schemas/filter-axis';
import type { MediaSummary } from '@/common/schemas/media';
import { filterRecords, type FilterSelection } from '@/common/utils/filters';
import { MediaCard } from './MediaCard';

const GRID_ID = 'media-grid';

export interface MediaScreenProps {
  entries: readonly MediaSummary[];
  /** The rail's groups and the axes, from `getMediaFilters()`. */
  taxonomy: FilterTaxonomy;
  selection: FilterSelection;
  basePath: string;
  dictionary: Dictionary;
}

export function MediaScreen({
  entries,
  taxonomy,
  selection,
  basePath,
  dictionary,
}: MediaScreenProps) {
  const { t, num } = dictionary;
  const shown = filterRecords(entries, selection, taxonomy.axes);

  return (
    <div className="route" id="main">
      <FilterRail
        taxonomy={taxonomy}
        selection={selection}
        records={entries}
        countLabel={`${num(shown.length)} ${t('ui.entriesCount')}`}
        basePath={basePath}
        dictionary={dictionary}
      />

      <div className="route__main">
        <div className="grid--tiles grid" id={GRID_ID}>
          {shown.map(entry => (
            <MediaCard key={entry.slug} entry={entry} dictionary={dictionary} />
          ))}
        </div>

        {shown.length === 0 && <p className="empty">{t('filter.noKind')}</p>}

        <CardReveal gridId={GRID_ID} />
      </div>
    </div>
  );
}
