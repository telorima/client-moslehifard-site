/**
 * The design work page's ORDER and its FACTS (prompt 19): title, blurb, description, the
 * three head plates, the facts table (with the record's own pairs), then the band.
 */
import { render, within } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { getIntl } from '@/common/i18n';
import type { DesignWork } from '@/common/schemas/design-work';
import type { LocaleImage } from '@/common/schemas/image';
import { DesignDetail } from '../DesignDetail';
import { DesignFacts } from '../DesignFacts';

function photo(n: number): LocaleImage {
  return { path: `2026/09/d${n}.webp`, alt: `Photograph ${n}`, width: 800, height: 1200 };
}

const work: DesignWork = {
  id: 1,
  slug: 'brass-handle',
  category: 'Object',
  year: 2024,
  status: 'Completed',
  sortOrder: 0,
  title: 'Brass Handle',
  blurb: 'A pull for a walnut door.',
  client: 'Private',
  scope: 'Design and prototype',
  materials: 'Brass',
  description: 'First paragraph.\n\nSecond paragraph.',
  team: ['M. Moslehi Fard'],
  facts: [{ k: 'Finish', v: 'Brushed' }],
  cover: photo(0),
  gallery: [photo(1), photo(2), photo(3)],
  credits: [],
};

function precedes(a: Element, b: Element): boolean {
  return Boolean(a.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING);
}

describe('DesignFacts', () => {
  it('prints the fixed rows, then the record’s own pairs', () => {
    const { container } = render(<DesignFacts work={work} dictionary={getIntl('en')} />);
    const keys = [...container.querySelectorAll('.spec__k')].map(k => k.textContent);
    expect(keys.at(-1)).toBe('Finish');
    expect(keys).toContain('Materials');
    expect(container.querySelector('.spec')).toHaveTextContent('Brushed');
  });
});

describe('DesignFacts — the fact rows (prompt 21)', () => {
  it('prints them after the fixed rows and BEFORE the free-text facts', () => {
    const withCredits: DesignWork = {
      ...work,
      credits: [{ label: 'Lead Architect', value: 'Mansoureh Moslehi' }],
    };
    const { container } = render(<DesignFacts work={withCredits} dictionary={getIntl('en')} />);
    const keys = [...container.querySelectorAll('.spec__k')].map(k => k.textContent);
    expect(keys.slice(-3)).toEqual(['Team', 'Lead Architect', 'Finish']);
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
