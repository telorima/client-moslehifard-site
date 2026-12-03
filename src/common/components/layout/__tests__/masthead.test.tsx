/**
 * The masthead after prompt 37: its logo link is the shared `Wordmark`, and its markup is
 * what it was — exactly one `#home` and one `.wordmark` in the document (the motion code finds
 * both by name) — and its two switches keep their chip, whatever the viewer's rail does
 * with its own copies (`surface="plain"`).
 *
 * `@/common/i18n/navigation` is mocked for the reason `language-switch.test.tsx` gives: the
 * re-prefixing is next-intl's and has its own tests.
 */
import { render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { Masthead } from '../Masthead';
import { ThemeSwitch } from '../ThemeSwitch';
import { Wordmark } from '../Wordmark';

vi.mock('@/common/i18n/navigation', () => ({
  localeHref: (locale: string) => `/${locale}`,
  usePathname: () => '/projects',
  Link: ({
    locale,
    href,
    children,
    ...props
  }: {
    locale: string;
    href: string;
    children: React.ReactNode;
  }) => (
    <a href={`/${locale}${href}`} {...props}>
      {children}
    </a>
  ),
}));

/* `MarkStepper` reads the router's pathname and measures its box; it is not under test. */
vi.mock('../MarkStepper', () => ({ MarkStepper: () => null }));

const CHIP = ['rounded-control', 'border', 'border-rule', 'bg-s-3', 'hover:border-a-1'];

describe('Masthead', () => {
  it('has exactly one #home and one .wordmark: the logo link home', () => {
    const { container } = render(<Masthead locale="en" />);
    expect(container.querySelectorAll('#home')).toHaveLength(1);
    expect(container.querySelectorAll('.wordmark')).toHaveLength(1);
    const home = screen.getByRole('link', { name: 'Moslehi Fard — Home' });
    expect(home).toHaveAttribute('id', 'home');
    expect(home).toHaveClass('wordmark', 'magnet');
    expect(home).toHaveAttribute('href', '/en');
    expect(home.querySelectorAll('.wordmark__logo')).toHaveLength(2);
    expect(home).toHaveTextContent(/^Moslehi Fard$/);
  });

  it('keeps the chip on both switches', () => {
    const { container } = render(<Masthead locale="fa" />);
    // In one wrapper since prompt 41 (`.masthead__switches`).
    const boxes = [...container.querySelectorAll('header > .masthead__switches > span')];
    expect(boxes).toHaveLength(2);
    for (const box of boxes) expect(box).toHaveClass(...CHIP);
  });
});

describe('the switch surfaces', () => {
  const LABELS = { toLight: 'Light', toDark: 'Dark' };

  it('is the chip with no surface given', () => {
    const { container } = render(<ThemeSwitch label="Theme" labels={LABELS} />);
    expect(container.firstElementChild).toHaveClass(...CHIP);
  });

  it('is bare on the plain surface, coloured like the rail icons', () => {
    const { container } = render(<ThemeSwitch label="Theme" labels={LABELS} surface="plain" />);
    const box = container.firstElementChild;
    for (const name of CHIP) expect(box).not.toHaveClass(name);
    expect(box).toHaveClass('text-t-lo', 'hover:text-t-hi');
  });
});

describe('Wordmark', () => {
  it('bakes in neither the id nor the class', () => {
    render(<Wordmark href="/fa" name="مصلحی فرد" label="مصلحی فرد — خانه" />);
    const link = screen.getByRole('link', { name: 'مصلحی فرد — خانه' });
    expect(link).not.toHaveAttribute('id');
    expect(link.getAttribute('class') ?? '').toBe('');
  });
});
