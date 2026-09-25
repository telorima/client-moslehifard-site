// src/modules/projects/components/ProjectFacts.tsx
/**
 * A project's facts table: its FILTER rows, then its FACT rows, and nothing else (prompt 24).
 *
 *  1. One row per VISIBLE axis the project holds a value on, in axis order — Type, Status,
 *     Scale, Year as seeded, then any axis the owner added ("Region"). The axis label is in
 *     this locale; a type list is joined with `list()`, a year shaped with `num()`
 *     (`FilterFactRows`). Resolved by `getProject` from `filter_axes` and `taxonomy_terms`.
 *  2. The record's fact rows, in the record's order — "Location", "Area", "Client" (moved out
 *     of their fixed columns by migration 0008), "Lead Architect: Mansoureh Moslehi", … Each is
 *     a label from `fact_labels` and this page's value, resolved by `getProject`, which drops
 *     a row whose label is hidden or missing or whose value is empty in this locale.
 *
 * ~~Type, status, scale, year, location, area, client as fixed rows~~ — REVERSED IN PROMPT 24:
 * the table has no fixed row any more. What used to be one is an axis row or a fact row.
 *
 * ONE COMPONENT, TWO PLACES (prompt 19). The detail page prints it under the head plates,
 * and the viewer's sidebar prints it again beside the photograph at ≥1280px
 * (`LightboxAside`). Both render THIS, so the two lists cannot drift. The sidebar restyles it
 * by scope (`.lbx-aside .spec` in `route.css`), never by prop.
 *
 * A Server Component. `SpecRow` drops a row whose value is empty.
 */
import { FilterFactRows, SpecRow } from '@/common/components/collection';
import type { Dictionary } from '@/common/i18n';
import type { Project } from '@/common/schemas/project';

export interface ProjectFactsProps {
  project: Project;
  dictionary: Dictionary;
}

export function ProjectFacts({ project, dictionary }: ProjectFactsProps) {
  return (
    <div className="spec">
      <FilterFactRows facts={project.filterFacts} dictionary={dictionary} />
      {project.credits.map((row, index) => (
        // Keyed by position: a record may carry the same label twice ("Design Team" on two
        // lines), and the order is the record's, so the index is the identity.
        <SpecRow key={`c-${index}`} label={row.label} value={row.value} />
      ))}
    </div>
  );
}
