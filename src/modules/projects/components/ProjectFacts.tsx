// src/modules/projects/components/ProjectFacts.tsx
/**
 * A project's facts table: type, status, scale, year, location, area, client.
 *
 * ONE COMPONENT, TWO PLACES (prompt 19). The detail page prints it under the head plates,
 * and the viewer's sidebar prints it again beside the photograph at ≥1280px
 * (`LightboxAside`). Both render THIS, so the two lists cannot drift: a row added here is
 * in both, and a row written by hand into the sidebar would have been a second copy.
 * The sidebar restyles it by scope (`.lbx-aside .spec` in `route.css`), never by prop.
 *
 * THEN THE RECORD'S FACT ROWS (prompt 21) — "Lead Architect: Mansoureh Moslehi" — each a
 * label from `fact_labels` and this page's value, already resolved by `getProject`, which
 * drops a row whose label is hidden or missing or whose value is empty. They come AFTER
 * the fixed rows and in the record's own order; the sidebar gets them by rendering this.
 *
 * A Server Component. `SpecRow` drops a row whose value is empty.
 */
import { SpecRow } from '@/common/components/collection';
import type { Dictionary } from '@/common/i18n';
import type { Project } from '@/common/schemas/project';

export interface ProjectFactsProps {
  project: Project;
  dictionary: Dictionary;
}

export function ProjectFacts({ project, dictionary }: ProjectFactsProps) {
  const { t, num, term, list } = dictionary;
  return (
    <div className="spec">
      <SpecRow label={t('spec.type')} value={list(project.types.map(type => term('type', type)))} />
      <SpecRow label={t('spec.status')} value={term('status', project.status)} />
      <SpecRow label={t('spec.scale')} value={term('scale', project.scale)} />
      <SpecRow label={t('spec.year')} value={num(project.year)} />
      <SpecRow label={t('spec.location')} value={project.location} />
      {/* `num` over the whole string, not the number: "4,180 m²" keeps its separator and
          its unit and gains Persian digits. */}
      <SpecRow label={t('spec.area')} value={num(project.area)} />
      <SpecRow label={t('spec.client')} value={project.client} />
      {project.credits.map((row, index) => (
        // Keyed by position: a record may carry the same label twice ("Design Team" on two
        // lines), and the order is the record's, so the index is the identity.
        <SpecRow key={`c-${index}`} label={row.label} value={row.value} />
      ))}
    </div>
  );
}
