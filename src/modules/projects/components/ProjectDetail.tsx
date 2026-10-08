// src/modules/projects/components/ProjectDetail.tsx
/**
 * One project's page.
 *
 * Ported from `legacy/js/ui/panel.js:170`, which built this as a string and swapped it
 * into the open panel. It is a route now, statically generated, with a URL that can be
 * sent to a client.
 *
 * ═══ THE ORDER (prompt 32), AT EVERY WIDTH ════════════════════════════════════════
 * Back link, title, blurb, THE FACTS, ONE photograph, the description, then the gallery
 * band with every other photograph. The one photograph is the cover, in `DetailPlates`'
 * single-plate geometry (its own ratio, capped at the content width and 80vh); a project
 * with no cover shows its first gallery photograph there instead. The two photographs that
 * used to sit beside the cover in the head now OPEN the band.
 *
 * `PROJECT_HEAD_PLATES` is that one, spelled once. `HEAD_PLATE_COUNT` is untouched: design
 * and media still take three into their heads.
 *
 * The previous order (description, three head plates, facts, band — prompts 19 and 31) is
 * ARCHIVED, not deleted, in `archive/ProjectDetailClassic.tsx`; its header says how to
 * restore it.
 *
 * ═══ FROM 80rem THE PAGE IS THE VIEWER (prompt 32) ═════════════════════════════════
 * `ProjectViewerEntry` opens the image viewer on the first photograph as the page mounts,
 * and `route.css` hides this article at that width (`.detail--project[data-viewer-entry]`,
 * only with scripting), so a visitor sees the photograph with the title, facts and
 * description beside it (`LightboxAside`), and closing the viewer leaves the page. The
 * viewer orders the set by document order, so its first slide is the single plate and
 * "next" walks the band. A project with no photograph has nothing to open: it renders
 * neither the entry nor the attribute, and stays a page at every width.
 *
 * Persian copy — title, blurb, description and the fact rows — comes out of the database
 * verbatim via `toLocaleProject`. Nothing here reshapes it. The vocabulary around it
 * (`Residential`, `Completed`, `Large`) is canonical English in the column and is
 * translated by `term()`, because it is interface, not content.
 */
import { BackLink, DetailPlates, GalleryBand } from '@/common/components/collection';
import { LightboxAside } from '@/common/components/lightbox';
import type { Dictionary } from '@/common/i18n';
import { localeHref } from '@/common/i18n/navigation';
import type { Project } from '@/common/schemas/project';
import { ProjectFacts } from './ProjectFacts';
import { ProjectViewerEntry } from './ProjectViewerEntry';

/** How many photographs the project page's head takes: the cover, alone (prompt 32). */
const PROJECT_HEAD_PLATES = 1;

export interface ProjectDetailProps {
  project: Project;
  dictionary: Dictionary;
}

export function ProjectDetail({ project, dictionary }: ProjectDetailProps) {
  const { t, locale } = dictionary;
  const listHref = localeHref(locale, '/projects');

  // Cover first, then the gallery in its stored order — one list, split once, so nothing is
  // shown twice and nothing falls between the head and the band. With no cover the first
  // gallery photograph leads; with no photographs at all the head gets `[]` and
  // `DetailPlates` shows its placeholder plate (prompt 15).
  const images = [...(project.cover ? [project.cover] : []), ...project.gallery];
  const head = images.slice(0, PROJECT_HEAD_PLATES);
  const rest = images.slice(PROJECT_HEAD_PLATES);
  const hasPhotos = images.length > 0;

  // One element, rendered twice: on the page, and in the viewer's sidebar. `null` for a
  // project with no description — every imported one since prompt 24 moved its credit
  // paragraph into fact rows — so neither place prints an empty block.
  const description = project.description.trim() === '' ? null : <p>{project.description}</p>;
  const facts = <ProjectFacts project={project} dictionary={dictionary} />;

  return (
    <div className="route route--solo" id="main">
      <div className="route__main">
        <article
          className="detail detail--project"
          // Hidden at ≥80rem, with scripting, while the viewer covers it — see the header.
          data-viewer-entry={hasPhotos ? '' : undefined}
        >
          <BackLink href={listHref} label={t('ui.allProjects')} />

          <h1 className="detail__title">{project.title}</h1>
          <p className="detail__blurb">{project.blurb}</p>

          {facts}

          <DetailPlates images={head} />

          {description && <div className="prose">{description}</div>}

          {/* Every photograph past the head, in stored order: the two that used to share the
              head with the cover come first. Renders nothing when there are none. */}
          <GalleryBand images={rest} heading={t('ui.photographs')} moreLabel={t('ui.morePhotos')} />

          {/* Renders nothing here. The viewer shows it beside the photograph at ≥1280px:
              the same facts and the same description, not a copy of them. */}
          <LightboxAside
            title={project.title}
            back={{ href: listHref, label: t('ui.allProjects') }}
            facts={facts}
            moreLabel={t('ui.more')}
            lessLabel={t('ui.less')}
          >
            {description}
          </LightboxAside>

          {hasPhotos && <ProjectViewerEntry listHref={listHref} />}
        </article>
      </div>
    </div>
  );
}
