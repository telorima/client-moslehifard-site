/**
 * The ARCHIVED project page's order (prompts 19 and 31), kept pinned so the archive in
 * `../ProjectDetailClassic.tsx` still renders what it says it does if it is ever restored:
 * title, blurb, description, the three head plates, the facts table, then the band.
 * `ProjectFacts` itself is pinned beside the live page, in `../../__tests__/ProjectDetail.test.tsx`.
 */
import { render, within } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { getIntl } from '@/common/i18n';
import type { LocaleImage } from '@/common/schemas/image';
import type { Project } from '@/common/schemas/project';
import { ProjectDetailClassic } from '../ProjectDetailClassic';

function photo(n: number): LocaleImage {
  return { path: `2026/09/p${n}.webp`, alt: `Photograph ${n}`, width: 1200, height: 800 };
}

/**
 * The rows arrive resolved: `getProject` has attached each axis label and each value's label
 * in this locale (`resolveFilterFacts`), and each fact row's label (`resolveCredits`).
 */
const project: Project = {
  id: 1,
  slug: 'adib-apartment',
  filters: { type: ['Residential'], status: ['Completed'], scale: ['Large'], year: ['2021'] },
  sortOrder: 0,
  title: 'Adib Apartment',
  blurb: 'Seven floors over a narrow lot.',
  description: 'A courtyard cut through the middle of the block.',
  cover: photo(0),
  gallery: [photo(1), photo(2), photo(3), photo(4)],
  filterFacts: [
    { key: 'type', label: 'Type', kind: 'multi', values: ['Residential', 'Interior Design'] },
    { key: 'status', label: 'Status', kind: 'single', values: ['Completed'] },
    { key: 'scale', label: 'Scale', kind: 'single', values: ['Large'] },
    { key: 'year', label: 'Year', kind: 'year', values: ['2021'] },
  ],
  credits: [
    { label: 'Location', value: 'Tehran' },
    { label: 'Area', value: '4,180 m²' },
  ],
};

/** `a` comes before `b` in the document. */
function precedes(a: Element, b: Element): boolean {
  return Boolean(a.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING);
}

describe('ProjectDetailClassic (archived)', () => {
  it('reads title, blurb, description, three plates, the facts, then the band', () => {
    const { container } = render(
      <ProjectDetailClassic project={project} dictionary={getIntl('en')} />,
    );
    const article = container.querySelector('article.detail')!;
    const title = within(article as HTMLElement).getByRole('heading', { level: 1 });
    const blurb = article.querySelector(':scope > .detail__blurb')!;
    const prose = article.querySelector(':scope > .prose')!;
    const plates = [...article.querySelectorAll('.detail__plate')];
    const spec = article.querySelector(':scope > .spec')!;
    const band = article.querySelector('.gband__wrap')!;

    expect(plates).toHaveLength(3);
    expect(precedes(title, blurb)).toBe(true);
    expect(precedes(blurb, prose)).toBe(true);
    expect(precedes(prose, plates[0]!)).toBe(true);
    expect(precedes(plates[2]!, spec)).toBe(true);
    expect(precedes(spec, band)).toBe(true);

    // Nothing was dropped on the way: the description and the blurb are both there, and
    // the band holds the two photographs past the head.
    expect(prose).toHaveTextContent(project.description);
    expect(blurb).toHaveTextContent(project.blurb);
    expect(band.querySelectorAll('img')).toHaveLength(2);
    // The two-column wrapper is gone rather than left holding one child.
    expect(article.querySelector('.detail__cols')).toBeNull();
  });

  it('prints no description block at all for a project with none (prompt 24)', () => {
    // Every imported project's description was only its credit paragraph, moved into fact
    // rows by `move-facts`; an empty `.prose` would be a gap between the blurb and the plates.
    const { container } = render(
      <ProjectDetailClassic project={{ ...project, description: '' }} dictionary={getIntl('en')} />,
    );
    expect(container.querySelector('article.detail > .prose')).toBeNull();
  });
});
