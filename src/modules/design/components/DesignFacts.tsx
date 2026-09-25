// src/modules/design/components/DesignFacts.tsx
/**
 * A design work's facts table: category, year, status, client, scope, materials, team,
 * then the record's fact rows (prompt 21 — labels from `fact_labels`, resolved by
 * `getDesignWork`; see `ProjectFacts`), then the record's own free-text `facts` pairs.
 *
 * ONE COMPONENT, TWO PLACES (prompt 19): the detail page and the viewer's sidebar
 * (`LightboxAside`) both render this, so the sidebar never carries a hand-written copy.
 * See `ProjectFacts`.
 *
 * THE CUSTOM FACTS RENDER FROM THE RECORD, not from a label list: both halves of each
 * `{ k, v }` pair are translated (`legacy/data/works.fa.js:28` has Persian keys), so a
 * hardcoded list of labels would print English keys on the Persian page and drop any pair
 * an editor adds. `DesignDetail`'s header has the history.
 */
import { SpecRow } from '@/common/components/collection';
import type { Dictionary } from '@/common/i18n';
import type { DesignWork } from '@/common/schemas/design-work';

export interface DesignFactsProps {
  work: DesignWork;
  dictionary: Dictionary;
}

export function DesignFacts({ work, dictionary }: DesignFactsProps) {
  const { t, num, term, list } = dictionary;
  return (
    <div className="spec">
      <SpecRow label={t('filter.category')} value={term('cat', work.category)} />
      <SpecRow label={t('spec.year')} value={num(work.year)} />
      <SpecRow label={t('spec.status')} value={term('status', work.status)} />
      <SpecRow label={t('spec.client')} value={work.client} />
      <SpecRow label={t('spec.scope')} value={work.scope} />
      <SpecRow label={t('spec.materials')} value={work.materials} />
      <SpecRow label={t('spec.team')} value={list(work.team)} />
      {work.credits.map((row, index) => (
        <SpecRow key={`c-${index}`} label={row.label} value={row.value} />
      ))}
      {work.facts.map(fact => (
        <SpecRow key={fact.k} label={fact.k} value={fact.v} />
      ))}
    </div>
  );
}
