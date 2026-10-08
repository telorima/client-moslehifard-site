// src/modules/design/components/DesignCard.tsx
/**
 * One design work in the grid.
 *
 * Ported from `legacy/js/ui/panel.js:199`.
 *
 * ─── PARGAR'S TILE (prompt 25) ─────────────────────────────────────────────────────
 * The owner asked for pargar's own `/design` card back: a picture, then a title under
 * it, nothing else. `CardPlate`'s `tile` variant is a fixed SQUARE crop — see its header
 * for the four branches this reverses. The facts (category, status, year) and the blurb
 * are gone from the card; they still render on the work's detail page, unchanged.
 *
 * ~~PARGAR'S CARD (prompt 18)~~ SUPERSEDED IN PROMPT 25: the split text | picture card,
 * the `.card__body`, `CardFacts` and the `.card__note` blurb this paragraph described are
 * gone from this file — see above. The owner's prompt-18 instruction that no explanation
 * be removed from a card is reversed for design and media by this prompt's own request;
 * AGENTS.md 18.2 records the reversal.
 *
 * The picture is the work's uploaded cover, or an empty frame. It used to be a drawing
 * seeded by the slug and steered by the single category; prompt 14 reversed that, and
 * `CardPlate`'s header carries the argument. This file no longer calls the art layer.
 */
import Link from 'next/link';
import { CardPlate } from '@/common/components/collection';
import type { Dictionary } from '@/common/i18n';
import { localeHref } from '@/common/i18n/navigation';
import type { DesignWorkSummary } from '@/common/schemas/design-work';

export interface DesignCardProps {
  work: DesignWorkSummary;
  dictionary: Dictionary;
}

export function DesignCard({ work, dictionary }: DesignCardProps) {
  const { locale } = dictionary;

  return (
    <Link className="card card--tile magnet" href={localeHref(locale, `/design/${work.slug}`)}>
      <CardPlate image={work.cover} variant="tile" />
      <span className="card__title">{work.title}</span>
    </Link>
  );
}
