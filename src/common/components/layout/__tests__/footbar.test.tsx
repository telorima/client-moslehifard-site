/**
 * The footer bar after prompt 36: the city and the clock first, the copyright line last —
 * "© 2026 Moslehi Fard. All rights reserved." / "© ۲۰۲۶ مصلحی فرد. تمامی حقوق محفوظ است."
 *
 * The clock depends on the request (`connection()`), and the copyright's year on a cached
 * server function; both are async Server Components jsdom cannot render inside a tree, so the
 * bar is rendered with the clock stubbed and the copyright replaced by its synchronous line at
 * a fixed year, and the async wrapper is awaited on its own.
 */
import { render } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

vi.mock('next/cache', () => ({ cacheLife: vi.fn() }));
vi.mock('../TehranClock', () => ({
  TehranClock: () => <span className="footbar__clock">12:00</span>,
}));
vi.mock('../Copyright', async importOriginal => {
  const actual = await importOriginal<typeof import('../Copyright')>();
  return {
    ...actual,
    Copyright: ({ locale }: { locale: 'en' | 'fa' }) => (
      <actual.CopyrightLine locale={locale} year={2026} />
    ),
  };
});

const { Footbar } = await import('../Footbar');
const { Copyright: RealCopyright } =
  await vi.importActual<typeof import('../Copyright')>('../Copyright');
const { tehranYear } = await import('@/common/i18n/tehran-time');

describe('Footbar', () => {
  it('renders the city and clock first and the copyright last', () => {
    const { container } = render(<Footbar locale="en" />);
    const bar = container.querySelector('.footbar');
    expect(bar?.children).toHaveLength(2);
    expect(bar?.firstElementChild).toHaveClass('footbar__set');
    expect(bar?.firstElementChild).toHaveTextContent('Tehran');
    expect(bar?.lastElementChild).toHaveClass('footbar__copy');
    expect(bar?.lastElementChild).toHaveTextContent('© 2026 Moslehi Fard. All rights reserved.');
  });

  it('writes the year in Persian digits and the Persian sentence on /fa', () => {
    const { container } = render(<Footbar locale="fa" />);
    expect(container.querySelector('.footbar__copy')).toHaveTextContent(
      '© ۲۰۲۶ مصلحی فرد. تمامی حقوق محفوظ است.',
    );
  });
});

describe('Copyright', () => {
  it('renders the current Tehran year from the cached read', async () => {
    const element = await RealCopyright({ locale: 'en' });
    const { container } = render(element);
    expect(container.querySelector('.footbar__copy')).toHaveTextContent(
      `© ${tehranYear(new Date())} Moslehi Fard. All rights reserved.`,
    );
  });
});

describe('tehranYear', () => {
  it('is the Gregorian year IN TEHRAN, which turns over before London’s', () => {
    // 21:00 UTC on 31 December is 00:30 on 1 January in Tehran (UTC+03:30).
    expect(tehranYear(new Date('2026-12-31T21:00:00Z'))).toBe(2027);
    expect(tehranYear(new Date('2026-12-31T20:00:00Z'))).toBe(2026);
  });
});
