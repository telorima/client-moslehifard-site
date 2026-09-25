/**
 * The media entry page's ORDER and its FACTS (prompt 19): eyebrow, title, the excerpt
 * quote, the note, the three head plates, the facts table, the related project, then the
 * band. Nothing is removed; the eyebrow and the quote stay directly under the title.
 */
import { render, within } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { getIntl } from '@/common/i18n';
import type { LocaleImage } from '@/common/schemas/image';
import type { Media } from '@/common/schemas/media';
import { MediaDetail } from '../MediaDetail';
import { MediaFacts } from '../MediaFacts';

function photo(n: number): LocaleImage {
  return { path: `2026/09/m${n}.webp`, alt: `Photograph ${n}`, width: 1200, height: 900 };
}

const entry: Media = {
  id: 1,
  slug: 'domus-2024',
  filters: { type: ['Publication'], year: ['2024'] },
  projectSlug: null,
  sortOrder: 0,
  title: 'A House on a Slope',
  blurb: 'A review.',
  excerpt: 'The house steps down the hill.',
  context: 'Our note on the piece.',
  cover: photo(0),
  gallery: [photo(1), photo(2), photo(3)],
  filterFacts: [
    { key: 'type', label: 'Kind', kind: 'single', values: ['Publication'] },
    { key: 'year', label: 'Year', kind: 'year', values: ['2024'] },
  ],
  // Migration 0008 moved the outlet and the author into these rows, first.
  credits: [
    { label: 'Outlet', value: 'Domus' },
    { label: 'Author', value: 'A. Critic' },
  ],
  videos: [],
};

function precedes(a: Element, b: Element): boolean {
  return Boolean(a.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING);
}

describe('MediaFacts', () => {
  it('prints the FILTER rows in axis order, then the FACT rows, and nothing else', () => {
    const withCredits: Media = {
      ...entry,
      credits: [...entry.credits, { label: 'Photographer', value: 'Parham Taghioff' }],
    };
    const { container } = render(<MediaFacts entry={withCredits} dictionary={getIntl('en')} />);
    const keys = [...container.querySelectorAll('.spec__k')].map(k => k.textContent);
    expect(keys).toEqual(['Kind', 'Year', 'Outlet', 'Author', 'Photographer']);
  });

  it('has no author row of its own — an award simply carries no Author fact row', () => {
    const award: Media = { ...entry, credits: [{ label: 'Outlet', value: 'Domus' }] };
    const { container } = render(<MediaFacts entry={award} dictionary={getIntl('en')} />);
    expect(container.querySelectorAll('.spec__row')).toHaveLength(3);
  });
});

describe('MediaDetail', () => {
  it('reads eyebrow, title, quote, note, three plates, the facts, then the band', () => {
    const { container } = render(
      <MediaDetail entry={entry} project={null} dictionary={getIntl('en')} />,
    );
    const article = container.querySelector('article.detail') as HTMLElement;
    const eyebrow = article.querySelector('.detail__eyebrow')!;
    const title = within(article).getByRole('heading', { level: 1 });
    const quote = article.querySelector('blockquote.quote')!;
    const note = article.querySelector(':scope > .detail__note')!;
    const plates = [...article.querySelectorAll('.detail__plate')];
    const spec = article.querySelector(':scope > .spec')!;
    const band = article.querySelector('.gband__wrap')!;

    expect(plates).toHaveLength(3);
    expect(precedes(eyebrow, title)).toBe(true);
    expect(precedes(title, quote)).toBe(true);
    expect(precedes(quote, note)).toBe(true);
    expect(precedes(note, plates[0]!)).toBe(true);
    expect(precedes(plates[2]!, spec)).toBe(true);
    expect(precedes(spec, band)).toBe(true);
    expect(note).toHaveTextContent(entry.context);
    expect(article.querySelector('.detail__cols')).toBeNull();
  });

  it('reads the eyebrow’s kind and year from the filters (prompt 24)', () => {
    const { container } = render(
      <MediaDetail entry={entry} project={null} dictionary={getIntl('en')} />,
    );
    expect(container.querySelector('.detail__eyebrow')).toHaveTextContent('Publication · 2024');
  });
});
