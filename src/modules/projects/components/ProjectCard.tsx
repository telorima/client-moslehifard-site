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

/**
 * THE CARD SHOWS THE SEEDED AXES BY KEY (prompt 24). Its four facts were the `types`,
 * `status`, `scale` and `year` columns; they are values in `filters` now, under the axes of
 * those keys, and the card reads them there and labels them through the catalog exactly as
 * before — so the grid looks as it did. An axis the owner adds appears on the rail and in the
 * facts table, not on the card; a card's lines are its design, not a list of every axis.
 */
export function ProjectCard({ project, dictionary }: ProjectCardProps) {
  const { num, term, locale } = dictionary;
  const first = (key: string) => project.filters[key]?.[0] ?? '';

  return (
    <Link className="card magnet" href={localeHref(locale, `/projects/${project.slug}`)}>
      {/* A `<div>`, not the `<span>` it was: it holds a list, and a `<ul>` is not phrasing
          content. The link is transparent, so a block inside it is valid. */}
      <div className="card__body">
        <span className="card__title">{project.title}</span>
        <CardFacts
          facts={[
            term('type', first('type')),
            term('status', first('status')),
            term('scale', first('scale')),
            num(first('year')),
          ]}
        />
      </div>
      {/* The uploaded cover, or the shipped placeholder — `CardPlate` owns that rule. */}
      <CardPlate image={project.cover} />
    </Link>
  );
}
