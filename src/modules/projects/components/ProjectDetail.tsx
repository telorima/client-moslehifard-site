// src/modules/projects/components/ProjectDetail.tsx
/**
 * One project's page.
 *
 * Ported from `legacy/js/ui/panel.js:170`, which built this as a string and swapped it
 * into the open panel. It is a route now, statically generated, with a URL that can be
 * sent to a client.
 *
 * THE PHOTOGRAPHS are `common/components/collection`'s: `DetailPlates` takes the first
 * three and `GalleryBand` takes every one after them, so a gallery longer than two is no
 * longer truncated. `HEAD_PLATE_COUNT` is the one number they share — splitting the list
 * with a literal `3` here is how a page ends up showing its third photograph twice.
 *
 * There are no generated drawings on this page any more (prompt 14). A project with no
 * photographs shows none, and the page starts at its title; `CardPlate`'s header carries
 * the argument that was reversed and the cost of reversing it.
 *
 * Persian copy — title, blurb, description, location, client — comes out of the database
 * verbatim via `toLocaleProject`. Nothing here reshapes it. The vocabulary around it
 * (`Residential`, `Completed`, `Large`) is canonical English in the column and is
 * translated by `term()`, because it is interface, not content.
 */
import {
  BackLink,
  DetailPlates,
  GalleryBand,
  HEAD_PLATE_COUNT,
} from '@/common/components/collection';
import { LightboxAside } from '@/common/components/lightbox';
import type { Dictionary } from '@/common/i18n';
import { localeHref } from '@/common/i18n/navigation';
import type { Project } from '@/common/schemas/project';
import { ProjectFacts } from './ProjectFacts';

export interface ProjectDetailProps {
  project: Project;
  dictionary: Dictionary;
}

export function ProjectDetail({ project, dictionary }: ProjectDetailProps) {
  const { t, locale } = dictionary;

  // Cover first, then the gallery in its stored order — one list, split by the head's own
  // capacity so nothing is shown twice and nothing falls between the two components.
  const images = [...(project.cover ? [project.cover] : []), ...project.gallery];
  // One element, rendered twice: on the page, and in the viewer's sidebar. `null` for a
  // project with no description — every imported one since prompt 24 moved its credit
  // paragraph into fact rows — so neither place prints an empty block.
  const description = project.description.trim() === '' ? null : <p>{project.description}</p>;
  const facts = <ProjectFacts project={project} dictionary={dictionary} />;

  return (
    <div className="route route--solo" id="main">
      <div className="route__main">
        <article className="detail">
          <BackLink href={localeHref(locale, '/projects')} label={t('ui.allProjects')} />

          <h1 className="detail__title">{project.title}</h1>
          <p className="detail__blurb">{project.blurb}</p>

          {/* THE DESCRIPTION FIRST, then three photographs, then the facts (prompt 19):
              pargar's reading order, with nothing removed. The blurb stays directly under
              the title. */}
          {description && <div className="prose">{description}</div>}

          <DetailPlates images={images} />

          {facts}

          {/* Everything past the head, in stored order. Renders nothing when there is
              nothing left, which is every project today. */}
          <GalleryBand
            images={images.slice(HEAD_PLATE_COUNT)}
            heading={t('ui.photographs')}
            moreLabel={t('ui.morePhotos')}
          />

          {/* Renders nothing here. The viewer shows it beside the photograph at ≥1280px:
              the same facts and the same description, not a copy of them. */}
          <LightboxAside
            title={project.title}
            facts={facts}
            moreLabel={t('ui.more')}
            lessLabel={t('ui.less')}
          >
            {description}
          </LightboxAside>
        </article>
      </div>
    </div>
  );
}
