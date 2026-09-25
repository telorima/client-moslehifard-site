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
 * ─── `outlet` WAS `<Lat auto>`, NOT `<Lat>` (prompt 15) ───────────────────────────
 * SUPERSEDED IN PROMPT 25: the card carried no outlet since prompt 24 (see below) and now
 * carries no text at all beside the title, so `Lat` has no call site left in this file.
 * The note is kept as history: it is Latin in some records and Persian in others
 * (`legacy/data/works.fa.js:283` keeps "ArchDaily"), and plain `<Lat>` FORCES
 * `direction: ltr` — so a Persian outlet on a Persian card was rendered left-to-right.
 * `auto` reads the direction from the text and keeps the isolation that stops a Latin run
 * scrambling at a line boundary. See `Lat`.
 *
 * ─── PARGAR'S TILE (prompt 25) ─────────────────────────────────────────────────────
 * The owner asked for pargar's own `/media` card back: a picture, then a title under it,
 * nothing else. `CardPlate`'s `tile` variant is a fixed SQUARE crop — see its header. The
 * kind and year facts, and the blurb, are gone from the card; they still render on the
 * entry's detail page, unchanged.
 *
 * ~~PARGAR'S CARD (prompt 18)~~ SUPERSEDED IN PROMPT 25: the split text | picture card,
 * the `.card__body`, `CardFacts` and the `.card__note` blurb this paragraph described are
 * gone from this file — see above.
 *
 * ─── NO OUTLET ON THE CARD SINCE PROMPT 24 ────────────────────────────────────────
 * The outlet was a column; it is an Outlet FACT ROW now (migration 0008), and fact rows are
 * resolved only by the detail read — a list carries none (`withoutCredits`, prompt 21), so a
 * label rename never purges the index. Prompt 24 put the kind and year on the card instead,
 * read from `filters` by key; prompt 25 removes those too (see above) and the outlet stays
 * on the entry's page, in its facts table.
 */
import Link from 'next/link';
import { CardPlate } from '@/common/components/collection';
import type { Dictionary } from '@/common/i18n';
import { localeHref } from '@/common/i18n/navigation';
import type { MediaSummary } from '@/common/schemas/media';

export interface MediaCardProps {
  entry: MediaSummary;
  dictionary: Dictionary;
}

export function MediaCard({ entry, dictionary }: MediaCardProps) {
  const { locale } = dictionary;

  return (
    <Link className="card card--tile magnet" href={localeHref(locale, `/media/${entry.slug}`)}>
      {/* The entry's own cover, or the shipped placeholder. There is still no DRAWING to
          fall back to — prompt 14 removed that and prompt 15 did not bring it back. */}
      <CardPlate image={entry.cover} variant="tile" />
      <span className="card__title">{entry.title}</span>
    </Link>
  );
}
