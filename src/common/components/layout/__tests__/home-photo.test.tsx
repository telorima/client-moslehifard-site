/**
 * The front page on the photograph (prompt 41): the backdrop is the original file, served
 * unoptimized and decorative; every column carries its 01–05 numeral, hidden from the
 * accessibility tree so a column link is still named by its title alone; and the masthead's
 * two switches sit in one wrapper the index styles as a pair.
 *
 * Nothing here can see CSS (`css: false`), so what `home.css` does with these classes is
 * checked in a browser instead — AGENTS.md, prompt 41.
 */
import { render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { getIntl } from '@/common/i18n';
import { ColumnShell } from '../ColumnShell';
import { HomeBackdrop } from '../HomeBackdrop';
import { Masthead } from '../Masthead';

vi.mock('@/common/i18n/navigation', () => ({
  localeHref: (locale: string, path = '') => `/${locale}${path}`,
  usePathname: () => '/',
  Link: ({ href, children, ...props }: { href: string; children: React.ReactNode }) => (
    <a href={href} {...props}>
      {children}
    </a>
  ),
}));
vi.mock('../MarkStepper', () => ({ MarkStepper: () => null }));

describe('HomeBackdrop', () => {
  it('is the original photograph, unoptimized, decorative and fixed by its class', () => {
    const { container } = render(<HomeBackdrop />);
    const box = container.querySelector('.home-backdrop');
    expect(box).toHaveAttribute('aria-hidden', 'true');
    const img = container.querySelector('img.home-backdrop__img');
    expect(img).toHaveAttribute('alt', '');
    // `unoptimized`: the browser gets the file itself, not an optimizer URL, so prompt 42's
    // crops of the same file line up with it pixel for pixel.
    expect(img).toHaveAttribute('src', '/home/landing.jpg');
  });
});

describe('ColumnShell numerals', () => {
  it('numbers the five columns 01–05, aria-hidden, outside the link', () => {
    const { container } = render(<ColumnShell dictionary={getIntl('en')} cards={[]} />);
    const nums = [...container.querySelectorAll('.col__title > .col__num')];
    expect(nums.map(n => n.textContent)).toEqual(['01', '02', '03', '04', '05']);
    for (const n of nums) {
      expect(n).toHaveAttribute('aria-hidden', 'true');
      expect(n.closest('a')).toBeNull();
    }
    expect(screen.getByRole('link', { name: 'Projects' })).toHaveAttribute('href', '/en/projects');
  });

  it('shapes the numerals in Persian digits on /fa', () => {
    const { container } = render(<ColumnShell dictionary={getIntl('fa')} cards={[]} />);
    const nums = [...container.querySelectorAll('.col__num')].map(n => n.textContent);
    expect(nums).toEqual(['۰۱', '۰۲', '۰۳', '۰۴', '۰۵']);
  });
});

describe('Masthead switches', () => {
  it('wraps the theme and language switches in one pushed-to-the-end box', () => {
    const { container } = render(<Masthead locale="en" />);
    const box = container.querySelector('.masthead__switches');
    expect(box).toHaveClass('ms-auto');
    expect(box?.querySelector('.theme-switch')).not.toBeNull();
    expect(box?.querySelector('.lang-switch')).not.toBeNull();
  });
});
