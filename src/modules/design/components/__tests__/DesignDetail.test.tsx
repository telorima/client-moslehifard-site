/**
 * The design work page's ORDER and its FACTS (prompt 19): title, blurb, description, the
 * three head plates, the facts table, then the band. Since prompt 24 the facts table is the
 * filter rows, then the fact rows, and nothing else — no fixed row, no free-text pair.
 */
import { render, within } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { getIntl } from '@/common/i18n';
import type { DesignWork } from '@/common/schemas/design-work';
import { DESIGN_SECTION_KEYS } from '@/common/schemas/detail-layout';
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
  layout: 'vertical',
  sectionOrder: [...DESIGN_SECTION_KEYS],
  showCover: true,
};

function precedes(a: Element, b: Element): boolean {
  return Boolean(a.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING);
}

/** The one content column under the header (prompt 31): every section is its child. */
function body(article: Element): Element {
  const column = article.querySelector(':scope > .detail__body');
  if (!column) throw new Error('no .detail__body');
  return column;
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
    const prose = body(article).querySelector(':scope > .prose')!;
    const plates = [...article.querySelectorAll('.detail__plate')];
    const spec = body(article).querySelector(':scope > .spec')!;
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
    const section = body(article).querySelector(':scope > .detail__pdf')!;
    const prose = body(article).querySelector(':scope > .prose')!;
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
      reload: 'بارگذاری دوبارهٔ PDF',
    });
  });
});

/**
 * THE LAYOUT (prompt 28): the vertical page in the owner's order, the split page's two
 * columns, and the split that falls back to the vertical default when there is no PDF.
 */
describe('DesignDetail — layouts', () => {
  const PDF = '/api/media/2026/09/0123456789abcdef0123456789abcdef.pdf';
  const withPdf: DesignWork = { ...work, pdf: { src: PDF } };

  it('marks the article so the facts table runs the full width (not the 68ch measure)', () => {
    const { container } = render(<DesignDetail work={work} dictionary={getIntl('en')} />);
    const article = container.querySelector('article.detail')!;
    expect(article).toHaveClass('detail--design');
    expect(article).not.toHaveClass('detail--split');
  });

  it('renders the vertical sections in a CUSTOM order — the PDF first, then the facts', () => {
    const { container } = render(
      <DesignDetail
        work={{ ...withPdf, sectionOrder: ['pdf', 'facts', 'description', 'photos', 'gallery'] }}
        dictionary={getIntl('en')}
      />,
    );
    const article = container.querySelector('article.detail')!;
    const blurb = article.querySelector(':scope > .detail__blurb')!;
    const pdf = body(article).querySelector(':scope > .detail__pdf')!;
    const spec = body(article).querySelector(':scope > .spec')!;
    const prose = body(article).querySelector(':scope > .prose')!;
    const plates = body(article).querySelector(':scope > .detail__plates')!;
    const band = article.querySelector('.gband__wrap')!;

    // The header is not a section: the blurb still comes first.
    expect(precedes(blurb, pdf)).toBe(true);
    expect(precedes(pdf, spec)).toBe(true);
    expect(precedes(spec, prose)).toBe(true);
    expect(precedes(prose, plates)).toBe(true);
    expect(precedes(plates, band)).toBe(true);
    expect(article.querySelector('.detail__split')).toBeNull();
  });

  it('renders the split: the PDF column first in the source, then plates, facts, description', () => {
    const { container } = render(
      <DesignDetail work={{ ...withPdf, layout: 'split' }} dictionary={getIntl('en')} />,
    );
    const article = container.querySelector('article.detail')!;
    expect(article).toHaveClass('detail--design', 'detail--split');

    const split = body(article).querySelector(':scope > .detail__split')!;
    expect(split).toHaveClass('detail__split--sticky');
    const columns = [...split.children];
    expect(columns.map(column => column.className)).toEqual([
      'detail__col detail__col--media',
      'detail__col detail__col--body',
    ]);
    expect(columns[0]!.querySelector(':scope > .detail__pdf')).not.toBeNull();
    expect([...columns[1]!.children].map(child => child.className)).toEqual([
      'detail__plates',
      'spec',
      'prose',
    ]);
    // The header above the split, the band after it, full width.
    expect(precedes(article.querySelector('.detail__blurb')!, split)).toBe(true);
    expect(precedes(split, article.querySelector('.gband__wrap')!)).toBe(true);
    expect(split.querySelector('.gband__wrap')).toBeNull();
  });

  it('falls back to the vertical DEFAULT order when a split work has no PDF', () => {
    const { container } = render(
      <DesignDetail
        work={{
          ...work,
          layout: 'split',
          sectionOrder: ['facts', 'gallery', 'photos', 'pdf', 'description'],
        }}
        dictionary={getIntl('en')}
      />,
    );
    const article = container.querySelector('article.detail')!;
    expect(article.querySelector('.detail__split')).toBeNull();
    expect(article).not.toHaveClass('detail--split');
    const prose = body(article).querySelector(':scope > .prose')!;
    const plates = body(article).querySelector(':scope > .detail__plates')!;
    const spec = body(article).querySelector(':scope > .spec')!;
    expect(precedes(prose, plates)).toBe(true);
    expect(precedes(plates, spec)).toBe(true);
  });
});

/**
 * THE CONTENT COLUMN AND THE COVER SWITCH (prompt 31): everything under the header is in one
 * `.detail__body`; `showCover` off leaves the cover out of the plates, and with no gallery
 * either there is no photos section at all — not the placeholder.
 */
describe('DesignDetail — the content column and the cover switch', () => {
  const PDF = '/api/media/2026/09/0123456789abcdef0123456789abcdef.pdf';
  const withPdf: DesignWork = { ...work, pdf: { src: PDF } };
  const header = ['detail__back', 'detail__title', 'detail__blurb', 'detail__body'];

  it.each([
    ['vertical', withPdf],
    ['split', { ...withPdf, layout: 'split' as const }],
  ])('puts every section inside .detail__body (%s)', (_label, record) => {
    const { container } = render(<DesignDetail work={record} dictionary={getIntl('en')} />);
    const article = container.querySelector('article.detail')!;
    // The article holds the header and the column, nothing else.
    expect([...article.children].map(child => child.classList[0])).toEqual(header);
    const column = body(article);
    for (const selector of ['.detail__plates', '.spec', '.prose', '.detail__pdf', '.gband__wrap']) {
      expect(column.querySelector(selector)).not.toBeNull();
    }
  });

  it('leaves the cover out of the plates when showCover is off', () => {
    const { container } = render(
      <DesignDetail work={{ ...work, showCover: false }} dictionary={getIntl('en')} />,
    );
    const plates = [...container.querySelectorAll('.detail__plate img')];
    expect(plates.map(img => img.getAttribute('alt'))).toEqual([
      'Photograph 1',
      'Photograph 2',
      'Photograph 3',
    ]);
    expect(container.innerHTML).not.toContain('d0.webp');
  });

  it('renders NO photos section and no placeholder with the cover off and no gallery', () => {
    const { container } = render(
      <DesignDetail
        work={{ ...withPdf, showCover: false, gallery: [] }}
        dictionary={getIntl('en')}
      />,
    );
    expect(container.querySelector('.detail__plates')).toBeNull();
    expect(container.querySelector('.detail__plate')).toBeNull();
    // The rest of the page is still there.
    expect(container.querySelector('.detail__pdf')).not.toBeNull();
  });

  it('keeps the placeholder for a work with no photographs whose cover switch is on', () => {
    const { container } = render(
      <DesignDetail work={{ ...work, cover: null, gallery: [] }} dictionary={getIntl('en')} />,
    );
    expect(container.querySelectorAll('.detail__plate')).toHaveLength(1);
  });

  it('keeps the PDF heading in the accessibility tree in the split, visually hidden from lg', () => {
    const { container } = render(
      <DesignDetail work={{ ...withPdf, layout: 'split' }} dictionary={getIntl('en')} />,
    );
    const heading = within(container).getByRole('heading', { name: 'PDF' });
    expect(heading).toHaveClass('sheet__h', 'lg:sr-only');
    expect(container.querySelector('.detail__pdf')).toHaveAttribute('aria-labelledby', heading.id);
  });

  it('shows the PDF heading in the vertical layout', () => {
    const { container } = render(<DesignDetail work={withPdf} dictionary={getIntl('en')} />);
    expect(within(container).getByRole('heading', { name: 'PDF' })).not.toHaveClass('lg:sr-only');
  });
});
