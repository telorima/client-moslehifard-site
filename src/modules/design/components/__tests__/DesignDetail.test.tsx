/**
 * The design work page's ORDER and its FACTS (prompt 19): title, blurb, description, the
 * three head plates, the facts table, then the band. Since prompt 24 the facts table is the
 * filter rows, then the fact rows, and nothing else — no fixed row, no free-text pair.
 */
import { render, within } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { getIntl } from '@/common/i18n';
import type { DesignWork } from '@/common/schemas/design-work';
import type { LocaleImage } from '@/common/schemas/image';
import { DesignDetail } from '../DesignDetail';
import { DesignFacts } from '../DesignFacts';

/**
 * pdf.js needs a Web Worker and a canvas that jsdom does not provide, and the real viewer
 * loads it through `next/dynamic` anyway — so the viewer is a stub that shows what it was
 * handed (prompt 27).
 */
vi.mock('@/common/components/pdf', () => ({
  PdfViewer: (props: { src: string; title: string; labels: Record<string, string> }) => (
    <div
      data-testid="pdf-viewer"
      data-src={props.src}
      data-title={props.title}
      data-labels={JSON.stringify(props.labels)}
    />
  ),
}));

function photo(n: number): LocaleImage {
  return { path: `2026/09/d${n}.webp`, alt: `Photograph ${n}`, width: 800, height: 1200 };
}

const work: DesignWork = {
  id: 1,
  slug: 'brass-handle',
  filters: { category: ['Object'], status: ['Completed'], year: ['2024'] },
  sortOrder: 0,
  title: 'Brass Handle',
  blurb: 'A pull for a walnut door.',
  description: 'First paragraph.\n\nSecond paragraph.',
  cover: photo(0),
  gallery: [photo(1), photo(2), photo(3)],
  filterFacts: [
    { key: 'category', label: 'Category', kind: 'single', values: ['Object'] },
    { key: 'status', label: 'Status', kind: 'single', values: ['Completed'] },
    { key: 'year', label: 'Year', kind: 'year', values: ['2024'] },
  ],
  // Migration 0008 moved client, scope, materials and the team into these rows, first.
  credits: [
    { label: 'Client', value: 'Private' },
    { label: 'Scope', value: 'Design and prototype' },
    { label: 'Materials', value: 'Brass' },
    { label: 'Design Team', value: 'M. Moslehi Fard' },
  ],
  pdf: null,
};

function precedes(a: Element, b: Element): boolean {
  return Boolean(a.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING);
}

describe('DesignFacts', () => {
  it('prints the FILTER rows in axis order, then the FACT rows, and nothing else', () => {
    const { container } = render(<DesignFacts work={work} dictionary={getIntl('en')} />);
    const keys = [...container.querySelectorAll('.spec__k')].map(k => k.textContent);
    expect(keys).toEqual([
      'Category',
      'Status',
      'Year',
      'Client',
      'Scope',
      'Materials',
      'Design Team',
    ]);
    expect(container.querySelector('.spec')).toHaveTextContent('Brass');
  });

  it('shapes a year axis with Persian digits on /fa', () => {
    const { container } = render(<DesignFacts work={work} dictionary={getIntl('fa')} />);
    expect(container.querySelector('.spec')).toHaveTextContent('۲۰۲۴');
  });
});

describe('DesignDetail', () => {
  it('reads title, blurb, description, three plates, the facts, then the band', () => {
    const { container } = render(<DesignDetail work={work} dictionary={getIntl('en')} />);
    const article = container.querySelector('article.detail') as HTMLElement;
    const title = within(article).getByRole('heading', { level: 1 });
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
    // Still split on blank lines: two paragraphs, not one wall of text.
    expect(prose.querySelectorAll('p')).toHaveLength(2);
    expect(article.querySelector('.detail__cols')).toBeNull();
  });
});

/**
 * THE PDF (prompt 27): a section after the description and before the head plates (D1) when
 * the work has one, and nothing at all when it has not.
 */
describe('DesignDetail — the PDF', () => {
  const PDF = '/api/media/2026/09/0123456789abcdef0123456789abcdef.pdf';

  it('renders no PDF section and no viewer for a work without one', () => {
    const { container, queryByTestId } = render(
      <DesignDetail work={work} dictionary={getIntl('en')} />,
    );
    expect(container.querySelector('.detail__pdf')).toBeNull();
    expect(queryByTestId('pdf-viewer')).toBeNull();
  });

  it('renders ONE viewer with the stored file, after the description and before the plates', () => {
    const { container, getAllByTestId } = render(
      <DesignDetail work={{ ...work, pdf: { src: PDF } }} dictionary={getIntl('en')} />,
    );
    const viewers = getAllByTestId('pdf-viewer');
    expect(viewers).toHaveLength(1);
    expect(viewers[0]).toHaveAttribute('data-src', PDF);
    expect(viewers[0]).toHaveAttribute('data-title', 'Brass Handle');

    const article = container.querySelector('article.detail')!;
    const section = article.querySelector(':scope > .detail__pdf')!;
    const prose = article.querySelector(':scope > .prose')!;
    const firstPlate = article.querySelector('.detail__plate')!;
    expect(within(section as HTMLElement).getByRole('heading', { level: 2 })).toHaveTextContent(
      'PDF',
    );
    expect(precedes(prose, section)).toBe(true);
    expect(precedes(section, firstPlate)).toBe(true);
  });

  it('hands the viewer its labels in the page language', () => {
    const { getByTestId } = render(
      <DesignDetail work={{ ...work, pdf: { src: PDF } }} dictionary={getIntl('fa')} />,
    );
    expect(JSON.parse(getByTestId('pdf-viewer').getAttribute('data-labels')!)).toEqual({
      loading: 'در حال بارگذاری PDF…',
      error: 'نمایش PDF ممکن نشد.',
      previous: 'صفحهٔ قبل',
      next: 'صفحهٔ بعد',
      page: '{page} / {total}',
      download: 'دانلود PDF',
    });
  });
});
