// src/modules/media/components/MediaCard.tsx
/**
 * One media entry in the grid.
 *
 * Ported from `legacy/js/ui/panel.js:259`.
 *
 * ─── THE SEEDED-FROM-THE-PROJECT DRAWING IS GONE (prompt 14) ──────────────────────
 * This card used to draw a picture seeded from the RELATED project's slug and steered by
 * that project's types, so a press cutting about Qeytarieh 08 carried the same picture the
 * project itself did. Prompt 14 removed the generated fallback for records, so an entry
 * shows its own uploaded cover — or, since prompt 15, the shipped placeholder. Which one
 * is `CardPlate`'s decision and is the same on all three grids.
 *
 * `projectTypes` therefore has no consumer here and is gone with it. The RULE it served is
 * genuinely lost, not relocated: an entry with no cover of its own no longer borrows the
 * building's picture, and an editor who wants the building on a cutting uploads it. The
 * placeholder does not bring it back — it is one shipped bitmap, not this project's
 * photograph. Recorded in AGENTS.md.
 *
 * ─── `outlet` IS `<Lat auto>`, NOT `<Lat>` (prompt 15) ────────────────────────────
 * It is Latin in some records and Persian in others (`legacy/data/works.fa.js:283` keeps
 * "ArchDaily"), and plain `<Lat>` FORCES `direction: ltr` — so a Persian outlet on a
 * Persian card was rendered left-to-right. `auto` reads the direction from the text and
 * keeps the isolation that stops a Latin run scrambling at a line boundary. See `Lat`.
 *
 * ─── PARGAR'S CARD (prompt 18) ────────────────────────────────────────────────────
 * The text half first, then the picture — see `ProjectCard`. A media entry has no status
 * and no scale, so its facts are outlet, kind and year, one a line; the outlet leads
 * because it is what a reader scans a press list by. The blurb stays under them.
 */
import Link from 'next/link';
import { CardFacts, CardPlate } from '@/common/components/collection';
import { Lat } from '@/common/components/layout';
import type { Dictionary } from '@/common/i18n';
import { localeHref } from '@/common/i18n/navigation';
import type { MediaSummary } from '@/common/schemas/media';

export interface MediaCardProps {
  entry: MediaSummary;
  dictionary: Dictionary;
}

export function MediaCard({ entry, dictionary }: MediaCardProps) {
  const { num, term, locale } = dictionary;

  return (
    <Link className="card magnet" href={localeHref(locale, `/media/${entry.slug}`)}>
      <div className="card__body">
        <span className="card__title">{entry.title}</span>
        <CardFacts
          facts={[
            <Lat auto key="outlet">
              {entry.outlet}
            </Lat>,
            term('kind', entry.type),
            num(entry.year),
          ]}
        />
        <span className="card__note">{entry.blurb}</span>
      </div>
      {/* The entry's own cover, or the shipped placeholder. There is still no DRAWING to
          fall back to — prompt 14 removed that and prompt 15 did not bring it back. */}
      <CardPlate image={entry.cover} />
    </Link>
  );
}
