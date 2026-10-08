/**
 * PARGAR'S TILE (prompt 25): a picture, then a title, nothing else. No facts, no blurb —
 * `CardFacts`, `.card__list` and `.card__note` are gone from this card, and so is any year
 * or category text. See `DesignCard.tsx`'s header for what this reverses.
 */
import { render } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { getIntl } from '@/common/i18n';
import type { DesignWorkSummary } from '@/common/schemas/design-work';
import { DesignCard } from '../DesignCard';

const work: DesignWorkSummary = {
  id: 1,
  slug: 'qeytarieh-08',
  sortOrder: 0,
  filters: { category: ['Residential'], status: ['Built'], year: ['2024'] },
  title: 'Qeytarieh 08',
  blurb: 'A house on a slope.',
  description: 'The full account.',
  cover: { path: '2026/08/aa.jpg', alt: 'Qeytarieh 08, street front', width: 3000, height: 2000 },
  gallery: [],
};

describe('DesignCard', () => {
  it('renders the picture and the title, and nothing else', () => {
    const { container } = render(<DesignCard work={work} dictionary={getIntl('en')} />);

    expect(container.querySelector('img')).not.toBeNull();
    expect(container.querySelector('.card__title')).toHaveTextContent('Qeytarieh 08');

    // No facts, no blurb — the split card's markup is gone from this card entirely.
    expect(container.querySelector('.card__list')).toBeNull();
    expect(container.querySelector('.card__note')).toBeNull();
    expect(container.querySelector('.card__body')).toBeNull();
    expect(container.textContent).not.toContain(work.blurb);
    expect(container.textContent).not.toContain('2024');
    expect(container.textContent).not.toContain('Residential');
  });

  it('renders the tile frame, not the split card frame', () => {
    const { container } = render(<DesignCard work={work} dictionary={getIntl('en')} />);
    const frame = container.querySelector('.card__frame');

    expect(frame?.classList.contains('card__frame--square')).toBe(true);
    expect(frame?.classList.contains('card__frame--natural')).toBe(false);
    expect(frame?.classList.contains('card__frame--crop')).toBe(false);
  });

  it('links to the work’s page in the rendered locale', () => {
    const { container: en } = render(<DesignCard work={work} dictionary={getIntl('en')} />);
    expect(en.querySelector('a')?.getAttribute('href')).toBe('/en/design/qeytarieh-08');

    const { container: fa } = render(<DesignCard work={work} dictionary={getIntl('fa')} />);
    expect(fa.querySelector('a')?.getAttribute('href')).toBe('/fa/design/qeytarieh-08');
  });
});
