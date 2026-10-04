// src/modules/projects/components/archive/ProjectDetailClassic.tsx
/**
 * ARCHIVED ON 2026-10-04 BY PROMPT 32. NOT RENDERED ANYWHERE.
 *
 * This is the project page as prompts 19 and 31 left it: title, blurb, the DESCRIPTION,
 * the three head plates (cover first), the facts table, then the gallery band. Prompt 32
 * replaced it with `../ProjectDetail.tsx` (facts, ONE plate, description, band) and kept this
 * copy so the owner can go back to the old order without reconstructing it from git.
 *
 * TO RESTORE IT: render `ProjectDetailClassic` from
 * `src/app/[locale]/(site)/projects/[slug]/page.tsx` in place of `ProjectDetail`, and export
 * it from `src/modules/projects/index.ts` (the route may only import the barrel). It is NOT
 * exported now, on purpose. Nothing else is needed: it uses only classes that still exist,
 * and it carries no `ProjectViewerEntry`, so a restored page would be a page again at every
 * width (drop the `.detail--project[data-viewer-entry]` rule in `route.css` only if you also
 * stop rendering the entry).
 *
 * It still typechecks, lints and has its own test (`__tests__/ProjectDetailClassic.test.tsx`),
 * so it keeps working while the shared components it uses change.
 *
 * ─── The original header ──────────────────────────────────────────────────────────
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
 * Persian copy — title, blurb, description, location, client — comes out of the database
 * verbatim via `toLocaleProject`. Nothing here reshapes it.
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
import { ProjectFacts } from '../ProjectFacts';

export interface ProjectDetailClassicProps {
  project: Project;
  dictionary: Dictionary;
}

export function ProjectDetailClassic({ project, dictionary }: ProjectDetailClassicProps) {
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
            back={{ href: localeHref(locale, '/projects'), label: t('ui.allProjects') }}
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
