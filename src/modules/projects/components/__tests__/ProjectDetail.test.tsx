/**
 * The project page's ORDER and its FACTS (prompt 19).
 *
 *  - The order is pargar's: title, blurb, description, the three head plates, the facts
 *    table, then the band. Nothing is removed; the blurb stays under the title.
 *  - `ProjectFacts` is the one list of rows. Here it is pinned on its own: since prompt 24 it
 *    is the FILTER rows in axis order, then the FACT rows in the record's order, and nothing
 *    else — no fixed row.
 */
import { render, within } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { getIntl } from '@/common/i18n';
import type { LocaleImage } from '@/common/schemas/image';
import type { Project } from '@/common/schemas/project';
import { ProjectDetail } from '../ProjectDetail';
import { ProjectFacts } from '../ProjectFacts';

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

describe('ProjectFacts', () => {
  it('prints the FILTER rows in axis order, then the FACT rows, and no fixed row (prompt 24)', () => {
    const withCredits: Project = {
      ...project,
      credits: [
        ...project.credits,
        { label: 'Lead Architect', value: 'Mansoureh Moslehi' },
        { label: 'Structure', value: 'Arup' },
      ],
    };
    const { container } = render(<ProjectFacts project={withCredits} dictionary={getIntl('en')} />);
    const keys = [...container.querySelectorAll('.spec__k')].map(k => k.textContent);
    expect(keys).toEqual([
      'Type',
      'Status',
      'Scale',
      'Year',
      'Location',
      'Area',
      'Lead Architect',
      'Structure',
    ]);
    expect(container.querySelector('.spec')).toHaveTextContent('Mansoureh Moslehi');
  });

  it('joins a multi axis with list() and prints an axis the owner added, in its place', () => {
    const withRegion: Project = {
      ...project,
      filterFacts: [
        ...project.filterFacts,
        { key: 'region', label: 'Region', kind: 'single', values: ['North'] },
      ],
      credits: [],
    };
    const { container } = render(<ProjectFacts project={withRegion} dictionary={getIntl('en')} />);
    const rows = [...container.querySelectorAll('.spec__row')].map(row => row.textContent);
    expect(rows[0]).toBe('TypeResidential, Interior Design');
    expect(rows.at(-1)).toBe('RegionNorth');
  });

  it('prints nothing it was not given — no location, area or client of its own', () => {
    const bare: Project = { ...project, filterFacts: [], credits: [] };
    const { container } = render(<ProjectFacts project={bare} dictionary={getIntl('en')} />);
    expect(container.querySelectorAll('.spec__row')).toHaveLength(0);
  });

  it('speaks Persian on the Persian page: Persian digits in a year, the Persian comma', () => {
    const fa: Project = {
      ...project,
      filterFacts: [
        { key: 'type', label: 'نوع', kind: 'multi', values: ['مسکونی', 'طراحی داخلی'] },
        { key: 'year', label: 'سال', kind: 'year', values: ['2021'] },
      ],
    };
    const { container } = render(<ProjectFacts project={fa} dictionary={getIntl('fa')} />);
    expect(container.querySelector('.spec__k')).toHaveTextContent('نوع');
    expect(container.querySelector('.spec')).toHaveTextContent('مسکونی، طراحی داخلی');
    expect(container.querySelector('.spec')).toHaveTextContent('۲۰۲۱');
  });
});

describe('ProjectDetail', () => {
  it('reads title, blurb, description, three plates, the facts, then the band', () => {
    const { container } = render(<ProjectDetail project={project} dictionary={getIntl('en')} />);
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
      <ProjectDetail project={{ ...project, description: '' }} dictionary={getIntl('en')} />,
    );
    expect(container.querySelector('article.detail > .prose')).toBeNull();
  });
});
