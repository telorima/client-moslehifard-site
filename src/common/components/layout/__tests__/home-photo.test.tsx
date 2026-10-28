/**
 * The front page on the photograph (prompt 41): the backdrop is one photograph per theme
 * (prompt 44), optimized and decorative; every column carries its 01–05 numeral, hidden from the
 * accessibility tree so a column link is still named by its title alone; and the masthead's
 * two switches sit in one wrapper the index styles as a pair.
 *
 * Nothing here can see CSS (`css: false`), so what `home.css` does with these classes is
 * checked in a browser instead — AGENTS.md, prompt 41.
 */
import { render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { getIntl } from '@/common/i18n';
import type { IndexCard } from '@/common/schemas/index-card';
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
  it('is one photograph per theme, ungraded, through the optimizer, decorative', () => {
    const { container } = render(<HomeBackdrop />);
    const box = container.querySelector('.home-backdrop');
    expect(box).toHaveAttribute('aria-hidden', 'true');
    // Prompt 44: the night photograph for the dark theme, the owner's own `landing` (no
    // grade) for the light one. `home.css` shows one of the two by `html[data-theme]`.
    const src = (cls: string) => {
      const img = container.querySelector(`img.home-backdrop__img.${cls}`);
      expect(img).toHaveAttribute('alt', '');
      const url = img?.getAttribute('src') ?? '';
      expect(url).toContain('/_next/image');
      return decodeURIComponent(url);
    };
    expect(src('home-backdrop__img--night')).toContain('/home/landing-night.webp');
    expect(src('home-backdrop__img--day')).toContain('/home/landing.webp');
    expect(container.querySelectorAll('img')).toHaveLength(2);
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

describe('ColumnShell row and picture card (prompt 43)', () => {
  const upload: IndexCard = {
    sectionId: 'projects',
    title: '',
    caption: '',
    image: { path: '2026/10/aa.jpg', alt: '.', width: 1200, height: 3000 },
  };

  it('gives every title its hairline, decorative and after the link, and drops the art host', () => {
    const { container } = render(<ColumnShell dictionary={getIntl('en')} cards={[]} />);
    const titles = [...container.querySelectorAll('.col > .col__title')];
    expect(titles).toHaveLength(5);
    for (const title of titles) {
      const line = title.querySelector(':scope > .col__line');
      expect(line).toHaveAttribute('aria-hidden', 'true');
      expect(line?.previousElementSibling).toHaveClass('col__hit');
    }
    expect(container.querySelector('.col__art, .col__card')).toBeNull();
  });

  it('holds ONE decorative card after the five sections, a figure per section in NAV order', () => {
    const { container } = render(<ColumnShell dictionary={getIntl('en')} cards={[upload]} />);
    const nav = container.querySelector('nav.cols');
    const card = nav?.lastElementChild;
    expect(card).toHaveClass('home-card');
    expect(card).toHaveAttribute('aria-hidden', 'true');
    const figures = [...(card?.querySelectorAll(':scope > figure.home-card__pic') ?? [])];
    expect(figures.map(f => f.getAttribute('data-i'))).toEqual(['0', '1', '2', '3', '4']);
    // The card adds no accessible content: the five title links are still the page's.
    expect(screen.getAllByRole('link')).toHaveLength(5);
    expect(screen.queryByRole('img')).toBeNull();
  });

  it('shows the uploaded picture, else the shipped banner — twice, the same URL, for the pool', () => {
    const { container } = render(<ColumnShell dictionary={getIntl('en')} cards={[upload]} />);
    const srcs = (i: number) =>
      [...container.querySelectorAll(`.home-card__pic[data-i='${i}'] img`)].map(img =>
        decodeURIComponent(img.getAttribute('src') ?? ''),
      );
    const projects = srcs(0);
    expect(projects).toHaveLength(2);
    expect(projects[0]).toContain('/api/media/2026/10/aa.jpg');
    expect(projects[1]).toBe(projects[0]);
    expect(srcs(1)[0]).toContain('/banners/design.webp');
    for (const img of container.querySelectorAll('.home-card img')) {
      expect(img).toHaveAttribute('alt', '');
      expect(img).toHaveAttribute('loading', 'lazy');
      expect(img).toHaveAttribute('fetchpriority', 'low');
    }
    expect(
      container.querySelector(".home-card__pic[data-i='0'] .home-card__mirror img"),
    ).not.toBeNull();
  });
});
