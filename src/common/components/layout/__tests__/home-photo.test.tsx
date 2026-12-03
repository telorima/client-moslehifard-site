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
import { HomeBackdrop, SHIPPED_DAY_SRC, SHIPPED_NIGHT_SRC, backdropSources } from '../HomeBackdrop';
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
    const { container } = render(
      <HomeBackdrop {...backdropSources({ nightImage: null, dayImage: null })} />,
    );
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

  // Prompt 46: an upload replaces its theme's shipped file, each theme on its own.
  it('falls back per theme to the shipped file', () => {
    const PATH = '2026/11/0123456789abcdef0123456789abcdef.jpg';
    expect(backdropSources({ nightImage: null, dayImage: null })).toEqual({
      nightSrc: SHIPPED_NIGHT_SRC,
      daySrc: SHIPPED_DAY_SRC,
    });
    expect(backdropSources({ nightImage: PATH, dayImage: null })).toEqual({
      nightSrc: `/api/media/${PATH}`,
      daySrc: SHIPPED_DAY_SRC,
    });
    expect(backdropSources({ nightImage: null, dayImage: PATH })).toEqual({
      nightSrc: SHIPPED_NIGHT_SRC,
      daySrc: `/api/media/${PATH}`,
    });
  });

  it('renders an uploaded picture through the optimizer, decorative, full width', () => {
    const PATH = '2026/11/0123456789abcdef0123456789abcdef.png';
    const { container } = render(
      <HomeBackdrop {...backdropSources({ nightImage: PATH, dayImage: null })} />,
    );
    const night = container.querySelector('img.home-backdrop__img--night');
    const url = decodeURIComponent(night?.getAttribute('src') ?? '');
    expect(url).toContain('/_next/image');
    expect(url).toContain(`/api/media/${PATH}`);
    expect(night).toHaveAttribute('alt', '');
    expect(night).toHaveAttribute('sizes', '100vw');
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

describe('ColumnShell columns, their hairlines and their pictures (prompt 45)', () => {
  // A card with an uploaded picture. ~~Since prompt 45 it gives the column its TITLE only~~ —
  // since 2026-11-02 its picture replaces that column's two crops again.
  const upload: IndexCard = {
    sectionId: 'projects',
    title: '',
    caption: '',
    image: { path: '2026/10/aa.jpg', alt: '.', width: 1200, height: 3000 },
  };

  it('gives every column its picture box before the title, and a hairline after its link', () => {
    const { container } = render(<ColumnShell dictionary={getIntl('en')} cards={[upload]} />);
    const cols = [...container.querySelectorAll('nav.cols > section.col')];
    expect(cols).toHaveLength(5);
    for (const col of cols) {
      const art = col.querySelector(':scope > .col__art');
      expect(art).not.toBeNull();
      expect(art?.nextElementSibling).toHaveClass('col__title');
      // The sweep's host: an empty, decorative span inside the box.
      const glass = art?.querySelector(':scope > .col__glass');
      expect(glass).toHaveAttribute('aria-hidden', 'true');
      expect(glass?.childElementCount).toBe(0);
      // `ensureArt`'s drawing fallback is not wired: no seed on the host.
      expect(art).not.toHaveAttribute('data-art');
      // The title is [numeral, link, hairline]; the hairline is decorative and after the link.
      const line = col.querySelector('.col__title > .col__line');
      expect(line).toHaveAttribute('aria-hidden', 'true');
      expect(line?.previousElementSibling).toHaveClass('col__hit');
    }
    // No picture card: the five links are the page's only accessible content.
    expect(container.querySelector('nav.cols > :not(section)')).toBeNull();
    expect(screen.getAllByRole('link')).toHaveLength(5);
    expect(screen.queryByRole('img')).toBeNull();
  });

  it('shows each section its own crop of the backdrop, one per theme, decorative and lazy', () => {
    const { container } = render(<ColumnShell dictionary={getIntl('en')} cards={[]} />);
    const ids = ['projects', 'design', 'media', 'about', 'contact'];
    ids.forEach((id, i) => {
      const imgs = [...container.querySelectorAll(`.col[data-i='${i}'] .col__art img`)];
      expect(imgs.map(img => img.className)).toEqual([
        'col__photo col__photo--night',
        'col__photo col__photo--day',
      ]);
      const [night, day] = imgs.map(img => decodeURIComponent(img.getAttribute('src') ?? ''));
      expect(night).toContain(`/home/hover/${id}-night.webp`);
      expect(day).toContain(`/home/hover/${id}-day.webp`);
    });
    // Nothing uploaded: no upload, and the banners are not shown on the index.
    expect(container.innerHTML).not.toContain('/api/media/');
    expect(container.innerHTML).not.toContain('/banners/');
    const imgs = [...container.querySelectorAll('.col__art img')];
    expect(imgs).toHaveLength(10);
    for (const img of imgs) {
      expect(img).toHaveAttribute('alt', '');
      expect(img).toHaveAttribute('loading', 'lazy');
      expect(img).toHaveAttribute('fetchpriority', 'low');
    }
  });

  // 2026-11-02: the dashboard's index-card picture changes the hover picture, same style.
  it("shows a card's uploaded picture in place of both crops, in both themes", () => {
    const { container } = render(<ColumnShell dictionary={getIntl('en')} cards={[upload]} />);
    const own = [...container.querySelectorAll(".col[data-id='projects'] .col__art img")];
    expect(own.map(img => img.className)).toEqual(['col__photo col__photo--upload']);
    expect(decodeURIComponent(own[0]?.getAttribute('src') ?? '')).toContain(
      '/api/media/2026/10/aa.jpg',
    );
    expect(own[0]).toHaveAttribute('alt', '');
    expect(own[0]).toHaveAttribute('loading', 'lazy');
    expect(own[0]).toHaveAttribute('fetchpriority', 'low');
    const srcs = [...container.querySelectorAll('.col__art img')].map(img =>
      decodeURIComponent(img.getAttribute('src') ?? ''),
    );
    const html = srcs.join(' ');
    expect(html).not.toContain('/home/hover/projects-');
    // The glass sweep stays, and the other four columns keep their crops.
    expect(
      container.querySelector(".col[data-id='projects'] .col__art > .col__glass"),
    ).not.toBeNull();
    expect(container.querySelectorAll('.col__art img')).toHaveLength(9);
    expect(html).toContain('/home/hover/design-night.webp');
  });
});
