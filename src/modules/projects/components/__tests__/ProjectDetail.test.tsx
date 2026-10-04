/**
 * The project page's ORDER and its FACTS.
 *
 *  - The order since prompt 32: title, blurb, the facts table, ONE head plate (the cover, or
 *    the first gallery photograph without one), the description, then the band with every
 *    other photograph. The prompt-19 order is archived and pinned in
 *    `../archive/__tests__/ProjectDetailClassic.test.tsx`.
 *  - `ProjectFacts` is the one list of rows. Here it is pinned on its own: since prompt 24 it
 *    is the FILTER rows in axis order, then the FACT rows in the record's order, and nothing
 *    else — no fixed row.
 */
import { render, within } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { getIntl } from '@/common/i18n';
import type { LocaleImage } from '@/common/schemas/image';
import type { Project } from '@/common/schemas/project';
import { ProjectDetail } from '../ProjectDetail';

// `ProjectViewerEntry` reads the router; with no lightbox group above it, it opens nothing.
vi.mock('next/navigation', async importOriginal => ({
  ...(await importOriginal<typeof import('next/navigation')>()),
  useRouter: () => ({ back: vi.fn(), replace: vi.fn() }),
}));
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
  /** The `alt`s of the images inside `root`, in document order. */
  const alts = (root: Element) => [...root.querySelectorAll('img')].map(img => img.alt);

  it('reads title, blurb, the facts, ONE plate, the description, then the band (prompt 32)', () => {
    const { container } = render(<ProjectDetail project={project} dictionary={getIntl('en')} />);
    const article = container.querySelector('article.detail')!;
    const title = within(article as HTMLElement).getByRole('heading', { level: 1 });
    const blurb = article.querySelector(':scope > .detail__blurb')!;
    const spec = article.querySelector(':scope > .spec')!;
    const plates = [...article.querySelectorAll('.detail__plate')];
    const prose = article.querySelector(':scope > .prose')!;
    const band = article.querySelector('.gband__wrap')!;

    expect(plates).toHaveLength(1);
    expect(article.querySelector('.detail__plates')).toHaveAttribute('data-count', '1');
    expect(precedes(title, blurb)).toBe(true);
    expect(precedes(blurb, spec)).toBe(true);
    expect(precedes(spec, plates[0]!)).toBe(true);
    expect(precedes(plates[0]!, prose)).toBe(true);
    expect(precedes(prose, band)).toBe(true);

    // Nothing was dropped on the way: the description and the blurb are both there.
    expect(prose).toHaveTextContent(project.description);
    expect(blurb).toHaveTextContent(project.blurb);
    expect(article.querySelector('.detail__cols')).toBeNull();
  });

  it('puts the cover alone in the head; the photographs that shared it lead the band', () => {
    const { container } = render(<ProjectDetail project={project} dictionary={getIntl('en')} />);
    expect(alts(container.querySelector('.detail__plates')!)).toEqual(['Photograph 0']);
    // 1 and 2 were plates two and three before prompt 32; they now open the band.
    expect(alts(container.querySelector('.gband__wrap')!)).toEqual([
      'Photograph 1',
      'Photograph 2',
      'Photograph 3',
      'Photograph 4',
    ]);
  });

  it('holds the cover only, and the band the two, for a cover and two gallery photographs', () => {
    const { container } = render(
      <ProjectDetail
        project={{ ...project, gallery: [photo(1), photo(2)] }}
        dictionary={getIntl('en')}
      />,
    );
    expect(alts(container.querySelector('.detail__plates')!)).toEqual(['Photograph 0']);
    expect(alts(container.querySelector('.gband__wrap')!)).toEqual([
      'Photograph 1',
      'Photograph 2',
    ]);
  });

  it('leads with the first gallery photograph when there is no cover', () => {
    const { container } = render(
      <ProjectDetail project={{ ...project, cover: null }} dictionary={getIntl('en')} />,
    );
    expect(alts(container.querySelector('.detail__plates')!)).toEqual(['Photograph 1']);
    expect(alts(container.querySelector('.gband__wrap')!)).toEqual([
      'Photograph 2',
      'Photograph 3',
      'Photograph 4',
    ]);
  });

  it('shows the placeholder plate, no band, and stays a page with no photographs', () => {
    const { container } = render(
      <ProjectDetail
        project={{ ...project, cover: null, gallery: [] }}
        dictionary={getIntl('en')}
      />,
    );
    const article = container.querySelector('article.detail')!;
    const plates = article.querySelectorAll('.detail__plate');
    expect(plates).toHaveLength(1);
    // The shipped placeholder is decorative: `alt=""`.
    expect(alts(plates[0]!)).toEqual(['']);
    expect(article.querySelector('.gband__wrap')).toBeNull();
    // Nothing for the viewer to open, so nothing hides the page at ≥80rem.
    expect(article).not.toHaveAttribute('data-viewer-entry');
  });

  it('marks the article for the desktop viewer entry when it has a photograph', () => {
    const { container } = render(<ProjectDetail project={project} dictionary={getIntl('en')} />);
    const article = container.querySelector('article.detail')!;
    expect(article).toHaveClass('detail--project');
    expect(article).toHaveAttribute('data-viewer-entry');
  });

  it('prints no description block at all for a project with none (prompt 24)', () => {
    // Every imported project's description was only its credit paragraph, moved into fact
    // rows by `move-facts`; an empty `.prose` would be a gap between the plate and the band.
    const { container } = render(
      <ProjectDetail project={{ ...project, description: '' }} dictionary={getIntl('en')} />,
    );
    expect(container.querySelector('article.detail > .prose')).toBeNull();
  });
});
