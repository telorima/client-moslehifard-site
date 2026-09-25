// src/common/components/collection/FilterFactRows.tsx
/**
 * The AXIS rows of a detail page's facts table (prompt 24) — "Type: Residential", "Year:
 * 2023" — one `SpecRow` per visible axis the record holds a value on, in axis order.
 *
 * Promoted here rather than written three times: `ProjectFacts`, `DesignFacts` and
 * `MediaFacts` all print these rows first, and the one rule worth having once is how a value
 * list becomes a cell — a `multi` axis joined with `list()` (the comma of the page's script),
 * a `year` shaped with `num()` (Persian digits on `/fa`), anything else as its label. The rows
 * arrive resolved by the cached detail read (`resolveFilterFacts`): the axis label in this
 * locale, each value labelled term -> catalog -> raw, hidden axes already left out.
 */
import type { Dictionary } from '@/common/i18n';
import type { FilterFact } from '@/common/schemas/filter-axis';
import { SpecRow } from './SpecRow';

export interface FilterFactRowsProps {
  facts: readonly FilterFact[];
  dictionary: Dictionary;
}

export function FilterFactRows({ facts, dictionary }: FilterFactRowsProps) {
  const { num, list } = dictionary;
  return (
    <>
      {facts.map(fact => (
        <SpecRow
          key={`f-${fact.key}`}
          label={fact.label}
          value={fact.kind === 'year' ? list(fact.values.map(num)) : list(fact.values)}
        />
      ))}
    </>
  );
}
