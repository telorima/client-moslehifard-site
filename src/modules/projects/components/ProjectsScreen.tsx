// src/modules/projects/components/ProjectsScreen.tsx
/**
 * The projects index: the filter rail beside the grid.
 *
 * The whole screen is a Server Component. The only JavaScript it ships is `CardReveal`,
 * which adds a class, and `ProjectListMemory` (prompt 32), which notes a card click in
 * `sessionStorage` and keeps the list's scroll across Activity — the cards, the filter
 * links and the counts are all in the HTML.
 *
 * Since prompt 24 the rail is `common/components/collection`'s `FilterRail`, driven by the
 * subject's axes (`filter_axes`) rather than by four fixed keys, and the filtering is
 * `@/common/utils/filters` — the same helpers the design and media indexes use.
 */
import { CardReveal, FilterRail } from '@/common/components/collection';
import type { Dictionary } from '@/common/i18n';
import type { FilterTaxonomy } from '@/common/schemas/filter-axis';
import type { ProjectSummary } from '@/common/schemas/project';
import { filterRecords, type FilterSelection } from '@/common/utils/filters';
import { ProjectCard } from './ProjectCard';
import { ProjectListMemory } from './ProjectListMemory';

const GRID_ID = 'projects-grid';

export interface ProjectsScreenProps {
  projects: readonly ProjectSummary[];
  taxonomy: FilterTaxonomy;
  selection: FilterSelection;
  basePath: string;
  dictionary: Dictionary;
}

export function ProjectsScreen({
  projects,
  taxonomy,
  selection,
  basePath,
  dictionary,
}: ProjectsScreenProps) {
  const { t, num } = dictionary;
  // Filtered HERE, on the server. The legacy grid rendered all 76 cards and hid the
  // non-matching ones with `.is-out`; a server render has no reason to ship what it is
  // about to hide.
  const shown = filterRecords(projects, selection, taxonomy.axes);

  return (
    <div className="route" id="main">
      <FilterRail
        taxonomy={taxonomy}
        selection={selection}
        records={projects}
        countLabel={`${num(shown.length)} ${t('ui.projectsCount')}`}
        basePath={basePath}
        dictionary={dictionary}
      />

      <div className="route__main">
        <div className="grid" id={GRID_ID}>
          {shown.map(project => (
            <ProjectCard key={project.slug} project={project} dictionary={dictionary} />
          ))}
        </div>

        {shown.length === 0 && <p className="empty">{t('filter.noMatch')}</p>}

        <CardReveal gridId={GRID_ID} />
        {/* Remembers a card click at the viewer's width, so closing the project's viewer
            goes back here, and the scroll, so it comes back where it was (prompt 32). */}
        <ProjectListMemory gridId={GRID_ID} />
      </div>
    </div>
  );
}
