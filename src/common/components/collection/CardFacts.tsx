// src/common/components/collection/CardFacts.tsx
/**
 * The facts under a card's title, one a line — pargar's bullet-less list (prompt 18).
 *
 * Pargar's `/projects` card is a title and then a `<ul>` of Type, Status, Scale and Year,
 * each on its own line. All three grids here take that shape with their own facts, so the
 * list is one component beside `CardPlate` rather than three copies of the same markup that
 * drift apart. `route.css` styles `.card__list` / `.card__li`; the classes are new rather
 * than `.card__meta` / `.card__year` repurposed, because those two are `panel.css`'s (a
 * port) and still describe the old one-line meta.
 *
 * A fact that comes out EMPTY is dropped rather than rendered as a blank line: a project
 * with no type, or a term the catalog cannot label, would otherwise leave a gap in the
 * list that reads as a layout fault.
 */
import type { ReactNode } from 'react';

export interface CardFactsProps {
  /** In display order. Strings are already translated (`term()`, `num()`). */
  facts: readonly ReactNode[];
}

export function CardFacts({ facts }: CardFactsProps) {
  const shown = facts.filter(fact => fact !== '' && fact !== null && fact !== undefined);

  return (
    <ul className="card__list">
      {shown.map((fact, i) => (
        // Index keys are right here: the list is fixed per card and never reorders.
        <li className="card__li" key={i}>
          {fact}
        </li>
      ))}
    </ul>
  );
}
