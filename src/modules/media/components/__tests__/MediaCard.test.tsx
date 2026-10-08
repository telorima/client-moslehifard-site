/**
 * PARGAR'S TILE (prompt 25): a picture, then a title, nothing else. No facts, no blurb —
 * `CardFacts`, `.card__list` and `.card__note` are gone from this card, and so is the kind
 * or year text prompt 24 had put there. See `MediaCard.tsx`'s header for what this reverses.
 */
import { render } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { getIntl } from '@/common/i18n';
import type { MediaSummary } from '@/common/schemas/media';
import { MediaCard } from '../MediaCard';

const entry: MediaSummary = {
  id: 1,
  slug: 'domus-2024',
  projectSlug: null,
  sortOrder: 0,
  filters: { type: ['Publication'], year: ['2024'] },
  title: 'A House on a Slope',
  blurb: 'A review.',
  excerpt: 'The house steps down the hill.',
  context: 'Our note on the piece.',
  cover: { path: '2026/09/m1.webp', alt: 'A House on a Slope, cover', width: 1200, height: 900 },
  gallery: [],
};

describe('MediaCard', () => {
  it('renders the picture and the title, and nothing else', () => {
    const { container } = render(<MediaCard entry={entry} dictionary={getIntl('en')} />);

    expect(container.querySelector('img')).not.toBeNull();
    expect(container.querySelector('.card__title')).toHaveTextContent('A House on a Slope');

    // No facts, no blurb — the split card's markup is gone from this card entirely.
    expect(container.querySelector('.card__list')).toBeNull();
    expect(container.querySelector('.card__note')).toBeNull();
    expect(container.querySelector('.card__body')).toBeNull();
    expect(container.textContent).not.toContain(entry.blurb);
    expect(container.textContent).not.toContain('2024');
    expect(container.textContent).not.toContain('Publication');
  });

  it('renders the tile frame, not the split card frame', () => {
    const { container } = render(<MediaCard entry={entry} dictionary={getIntl('en')} />);
    const frame = container.querySelector('.card__frame');

    expect(frame?.classList.contains('card__frame--square')).toBe(true);
    expect(frame?.classList.contains('card__frame--natural')).toBe(false);
    expect(frame?.classList.contains('card__frame--crop')).toBe(false);
  });

  it('links to the entry’s page in the rendered locale', () => {
    const { container: en } = render(<MediaCard entry={entry} dictionary={getIntl('en')} />);
    expect(en.querySelector('a')?.getAttribute('href')).toBe('/en/media/domus-2024');

    const { container: fa } = render(<MediaCard entry={entry} dictionary={getIntl('fa')} />);
    expect(fa.querySelector('a')?.getAttribute('href')).toBe('/fa/media/domus-2024');
  });
});
