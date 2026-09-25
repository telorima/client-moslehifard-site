// src/modules/design/components/DesignCard.tsx
/**
 * One design work in the grid.
 *
 * Ported from `legacy/js/ui/panel.js:199`. Two differences from the projects card and both
 * come from the record: the meta line is the CATEGORY alone (a work has one, where a
 * project carries a type and a status), and there is a `.card__note` under it holding the
 * blurb — the design panel showed the sentence on the card, the projects grid did not.
 *
 * The picture is the work's uploaded cover, or an empty frame. It used to be a drawing
 * seeded by the slug and steered by the single category; prompt 14 reversed that, and
 * `CardPlate`'s header carries the argument. This file no longer calls the art layer.
 *
 * PARGAR'S CARD (prompt 18): the text half first, then the picture — see `ProjectCard`.
 * The facts are category, status and year, one a line, and the blurb stays UNDER them:
 * the owner asked that no explanation be removed from a card.
 */
import Link from 'next/link';
import { CardFacts, CardPlate } from '@/common/components/collection';
import type { Dictionary } from '@/common/i18n';
import { localeHref } from '@/common/i18n/navigation';
import type { DesignWorkSummary } from '@/common/schemas/design-work';

export interface DesignCardProps {
  work: DesignWorkSummary;
  dictionary: Dictionary;
}

/** The seeded axes by key, from `filters` since prompt 24 — see `ProjectCard`. */
export function DesignCard({ work, dictionary }: DesignCardProps) {
  const { num, term, locale } = dictionary;
  const first = (key: string) => work.filters[key]?.[0] ?? '';

  return (
    <Link className="card magnet" href={localeHref(locale, `/design/${work.slug}`)}>
      <div className="card__body">
        <span className="card__title">{work.title}</span>
        <CardFacts
          facts={[
            term('cat', first('category')),
            term('status', first('status')),
            num(first('year')),
          ]}
        />
        <span className="card__note">{work.blurb}</span>
      </div>
      <CardPlate image={work.cover} />
    </Link>
  );
}
