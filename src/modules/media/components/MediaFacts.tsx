// src/modules/media/components/MediaFacts.tsx
/**
 * A media entry's facts table: its FILTER rows, then its FACT rows, and nothing else
 * (prompt 24) — see `ProjectFacts`, whose header carries the rule.
 *
 *  1. One row per visible axis the entry holds a value on, in axis order — Kind, Year as
 *     seeded. Resolved by `getMediaEntry`.
 *  2. The fact rows in the record's order — Outlet, Author (moved out of their columns by
 *     migration 0008; an award has no Author row), then any other.
 *
 * ~~Outlet, year, kind and author as fixed rows, then the fact rows, then the free-text
 * `facts` pairs~~ — REVERSED IN PROMPT 24. The free-text "Other facts" are retired with their
 * columns and no longer printed.
 *
 * ONE COMPONENT, TWO PLACES (prompt 19): the detail page and the viewer's sidebar
 * (`LightboxAside`) both render this.
 */
import { FilterFactRows, SpecRow } from '@/common/components/collection';
import type { Dictionary } from '@/common/i18n';
import type { Media } from '@/common/schemas/media';

export interface MediaFactsProps {
  entry: Media;
  dictionary: Dictionary;
}

export function MediaFacts({ entry, dictionary }: MediaFactsProps) {
  return (
    <div className="spec">
      <FilterFactRows facts={entry.filterFacts} dictionary={dictionary} />
      {entry.credits.map((row, index) => (
        <SpecRow key={`c-${index}`} label={row.label} value={row.value} />
      ))}
    </div>
  );
}
