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
  type: 'Publication',
  year: 2024,
  projectSlug: null,
  sortOrder: 0,
  title: 'A House on a Slope',
  outlet: 'Domus',
  blurb: 'A review.',
  author: 'A. Critic',
  excerpt: 'The house steps down the hill.',
  context: 'Our note on the piece.',
  facts: [{ k: 'Issue', v: '1087' }],
  cover: photo(0),
  gallery: [photo(1), photo(2), photo(3)],
  credits: [],
};

function precedes(a: Element, b: Element): boolean {
  return Boolean(a.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING);
}

describe('MediaFacts', () => {
  it('prints outlet, year, kind and author, then the record’s own pairs', () => {
    const { container } = render(<MediaFacts entry={entry} dictionary={getIntl('en')} />);
    const keys = [...container.querySelectorAll('.spec__k')].map(k => k.textContent);
    expect(keys).toHaveLength(5);
    expect(keys.at(-1)).toBe('Issue');
  });

  it('prints the fact rows (prompt 21) after the fixed rows and before the free-text pairs', () => {
    const withCredits: Media = {
      ...entry,
      credits: [{ label: 'Photographer', value: 'Parham Taghioff' }],
    };
    const { container } = render(<MediaFacts entry={withCredits} dictionary={getIntl('fa')} />);
    const keys = [...container.querySelectorAll('.spec__k')].map(k => k.textContent);
    expect(keys).toHaveLength(6);
    expect(keys.slice(-2)).toEqual(['Photographer', 'Issue']);
  });

  it('drops the author row for an entry with no author', () => {
    const { container } = render(
      <MediaFacts entry={{ ...entry, author: '' }} dictionary={getIntl('en')} />,
    );
    expect(container.querySelectorAll('.spec__row')).toHaveLength(4);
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
});
