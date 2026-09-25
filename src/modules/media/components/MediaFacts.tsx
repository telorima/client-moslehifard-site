// src/modules/media/components/MediaFacts.tsx
/**
 * A media entry's facts table: outlet, year, kind, author, then the record's fact rows
 * (prompt 21 — resolved by `getMediaEntry`; see `ProjectFacts`), then the record's own
 * free-text `facts` pairs.
 *
 * ONE COMPONENT, TWO PLACES (prompt 19): the detail page and the viewer's sidebar
 * (`LightboxAside`) both render this. See `ProjectFacts`.
 *
 * `outlet` is `<Lat auto>`: it is Latin in some records and Persian in others, so its
 * direction is read from the text (`MediaDetail`'s header). `author` is empty for the award
 * records, and `SpecRow` drops the row rather than printing a blank one.
 */
import { SpecRow } from '@/common/components/collection';
import { Lat } from '@/common/components/layout';
import type { Dictionary } from '@/common/i18n';
import type { Media } from '@/common/schemas/media';

export interface MediaFactsProps {
  entry: Media;
  dictionary: Dictionary;
}

export function MediaFacts({ entry, dictionary }: MediaFactsProps) {
  const { t, num, term } = dictionary;
  return (
    <div className="spec">
      <SpecRow label={t('spec.outlet')} value={<Lat auto>{entry.outlet}</Lat>} />
      <SpecRow label={t('spec.year')} value={num(entry.year)} />
      <SpecRow label={t('filter.kind')} value={term('kind', entry.type)} />
      <SpecRow label={t('spec.author')} value={entry.author} />
      {entry.credits.map((row, index) => (
        <SpecRow key={`c-${index}`} label={row.label} value={row.value} />
      ))}
      {/* Both halves of a fact are translated — see `DesignFacts`. */}
      {entry.facts.map(fact => (
        <SpecRow key={fact.k} label={fact.k} value={fact.v} />
      ))}
    </div>
  );
}
