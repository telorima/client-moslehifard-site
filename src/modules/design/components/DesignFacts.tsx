// src/modules/design/components/DesignFacts.tsx
/**
 * A design work's facts table: its FILTER rows, then its FACT rows, and nothing else
 * (prompt 24) — see `ProjectFacts`, whose header carries the rule.
 *
 *  1. One row per visible axis the work holds a value on, in axis order — Category, Status,
 *     Year as seeded. Resolved by `getDesignWork`.
 *  2. The fact rows in the record's order — Client, Scope, Materials, Design Team (moved out
 *     of their columns by migration 0008), then any other.
 *
 * ~~Category, year, status, client, scope, materials and team as fixed rows, then the fact
 * rows, then the free-text `facts` pairs~~ — REVERSED IN PROMPT 24. The free-text "Other
 * facts" are retired with their columns and no longer printed.
 *
 * ONE COMPONENT, TWO PLACES (prompt 19): the detail page and the viewer's sidebar
 * (`LightboxAside`) both render this, so the sidebar never carries a hand-written copy.
 */
import { FilterFactRows, SpecRow } from '@/common/components/collection';
import type { Dictionary } from '@/common/i18n';
import type { DesignWork } from '@/common/schemas/design-work';

export interface DesignFactsProps {
  work: DesignWork;
  dictionary: Dictionary;
}

export function DesignFacts({ work, dictionary }: DesignFactsProps) {
  return (
    <div className="spec">
      <FilterFactRows facts={work.filterFacts} dictionary={dictionary} />
      {work.credits.map((row, index) => (
        <SpecRow key={`c-${index}`} label={row.label} value={row.value} />
      ))}
    </div>
  );
}
