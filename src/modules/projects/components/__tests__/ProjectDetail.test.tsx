/**
 * The project page's ORDER and its FACTS (prompt 19).
 *
 *  - The order is pargar's: title, blurb, description, the three head plates, the facts
 *    table, then the band. Nothing is removed; the blurb stays under the title.
 *  - `ProjectFacts` is the one list of rows. Here it is pinned on its own.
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

const project: Project = {
  id: 1,
  slug: 'adib-apartment',
  types: ['Residential'],
  status: 'Completed',
  scale: 'Large',
  year: 2021,
  area: '4,180 m²',
  sortOrder: 0,
  title: 'Adib Apartment',
  blurb: 'Seven floors over a narrow lot.',
  description: 'A courtyard cut through the middle of the block.',
  location: 'Tehran',
  client: '',
  cover: photo(0),
  gallery: [photo(1), photo(2), photo(3), photo(4)],
  credits: [],
};

/** `a` comes before `b` in the document. */
function precedes(a: Element, b: Element): boolean {
  return Boolean(a.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING);
}

describe('ProjectFacts', () => {
  it('prints every fact with a value, in order, and drops an empty one', () => {
    const { container } = render(<ProjectFacts project={project} dictionary={getIntl('en')} />);
    const keys = [...container.querySelectorAll('.spec__k')].map(k => k.textContent);
    expect(keys).toEqual(['Type', 'Status', 'Scale', 'Year', 'Location', 'Area']);
    expect(container.querySelector('.spec')).toHaveTextContent('4,180 m²');
  });

  it('prints the fact rows (prompt 21) AFTER the fixed rows, in the record’s order', () => {
    // The rows arrive resolved: `getProject` has already attached the label in this locale
    // and dropped any whose label is hidden or whose value is empty (`credit.test.ts`).
    const withCredits: Project = {
      ...project,
      credits: [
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

  it('speaks Persian on the Persian page', () => {
    const { container } = render(<ProjectFacts project={project} dictionary={getIntl('fa')} />);
    expect(container.querySelector('.spec__k')).toHaveTextContent('نوع');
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
});
