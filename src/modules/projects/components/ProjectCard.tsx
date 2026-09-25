// src/modules/projects/components/ProjectCard.tsx
/**
 * One project in the grid.
 *
 * Ported from `legacy/js/ui/panel.js:139`, with two changes that are the whole point of
 * this migration:
 *
 *  - It is a LINK to `/{locale}/projects/{slug}`, not a `<button data-slug>` that swapped a
 *    detail view into the same panel. The project has a URL now.
 *  - The picture is IN THE HTML. Since prompt 10 that is the record's uploaded cover; since
 *    prompt 14 a project with no cover shows an EMPTY FRAME rather than the drawing seeded
 *    from its slug. `CardPlate` owns that rule and its header carries the argument that was
 *    reversed to get here — this file no longer calls the art layer at all.
 *
 * `content-visibility: auto` stays exactly as `panel.css` has it. It is what makes 76 cards
 * cost roughly what the dozen on screen cost: an offscreen card skips layout and paint
 * entirely, and the intrinsic size (re-measured in `route.css` for the prompt-18 card) keeps
 * the scrollbar honest while it does.
 *
 * ─── PARGAR'S CARD (prompt 18) ────────────────────────────────────────────────────
 * Text on the inline-start half, the picture on the other: the body is FIRST in source
 * order and the frame second, so `/fa` mirrors with no rule of its own. Under the title,
 * pargar's bullet-less list in pargar's order — type, status, scale, year — one fact a
 * line. The year used to sit beside the title and "type — status" under it; `.card__year`
 * and `.card__meta` are no longer rendered (their rules stay in `panel.css`, a port).
 */
import Link from 'next/link';
import { CardFacts, CardPlate } from '@/common/components/collection';
import type { Dictionary } from '@/common/i18n';
import { localeHref } from '@/common/i18n/navigation';
import type { ProjectSummary } from '@/common/schemas/project';

export interface ProjectCardProps {
  project: ProjectSummary;
  dictionary: Dictionary;
}

export function ProjectCard({ project, dictionary }: ProjectCardProps) {
  const { num, term, locale } = dictionary;

  return (
    <Link className="card magnet" href={localeHref(locale, `/projects/${project.slug}`)}>
      {/* A `<div>`, not the `<span>` it was: it holds a list, and a `<ul>` is not phrasing
          content. The link is transparent, so a block inside it is valid. */}
      <div className="card__body">
        <span className="card__title">{project.title}</span>
        <CardFacts
          facts={[
            term('type', project.types[0] ?? ''),
            term('status', project.status),
            term('scale', project.scale),
            num(project.year),
          ]}
        />
      </div>
      {/* The uploaded cover, or the shipped placeholder — `CardPlate` owns that rule. */}
      <CardPlate image={project.cover} />
    </Link>
  );
}
