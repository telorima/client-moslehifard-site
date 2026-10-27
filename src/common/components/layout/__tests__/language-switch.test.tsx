/**
 * THE LANGUAGE BUTTON: one link, naming the language it goes to (prompt 20), and carrying
 * the front page's "EN / FA" pair (prompt 41).
 *
 * `@/common/i18n/navigation` is mocked rather than exercised for real: next-intl's `Link`
 * and `usePathname` re-prefix a path for the locale you ask for, and that machinery has
 * its own tests. What belongs to THIS component is narrower — which locale is "the other
 * one", what text and accessible name it gets, and that `href`/`locale`/`hrefLang`/`lang`
 * reach the link unchanged — so the mock renders a plain `<a>` from the same props the real
 * `Link` would receive.
 */
import { render, screen } from '@testing-library/react';
import { axe } from 'jest-axe';
import { describe, expect, it, vi } from 'vitest';
import { LanguageSwitch } from '../LanguageSwitch';

vi.mock('@/common/i18n/navigation', () => ({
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
    <a href={href} data-locale={locale} {...props}>
      {children}
    </a>
  ),
}));

const NAMES = { en: 'English', fa: 'فارسی' };

describe('LanguageSwitch', () => {
  it('on /en renders FA, linking to the fa version of the same path', () => {
    render(<LanguageSwitch current="en" names={NAMES} />);

    const link = screen.getByRole('link', { name: 'فارسی' });
    expect(link.querySelector('.lang-switch__single')).toHaveTextContent(/^FA$/);
    // The path is unchanged; the target locale is what re-prefixes it — that is `Link`'s
    // job, exercised by next-intl's own tests, not re-proven here.
    expect(link).toHaveAttribute('href', '/projects');
    expect(link).toHaveAttribute('data-locale', 'fa');
    expect(link).toHaveAttribute('hreflang', 'fa');
    expect(link).toHaveAttribute('lang', 'fa');
    expect(link.className).toContain('magnet');
  });

  it('on /fa renders EN, linking to the en version of the same path', () => {
    render(<LanguageSwitch current="fa" names={NAMES} />);

    const link = screen.getByRole('link', { name: 'English' });
    expect(link.querySelector('.lang-switch__single')).toHaveTextContent(/^EN$/);
    expect(link).toHaveAttribute('href', '/projects');
    expect(link).toHaveAttribute('data-locale', 'en');
    expect(link).toHaveAttribute('hreflang', 'en');
    expect(link).toHaveAttribute('lang', 'en');
  });

  // Prompt 41: the front page reads "EN / FA" with the current code dimmed. Both texts are
  // in the HTML inside the SAME link; `home.css` shows the pair on the index only.
  it('also carries the index pair, EN / FA in that order, marking the current code', () => {
    for (const current of ['en', 'fa'] as const) {
      const { container, unmount } = render(<LanguageSwitch current={current} names={NAMES} />);
      const pair = container.querySelector('.lang-switch__pair');
      expect(pair).toHaveTextContent(/^EN \/ FA$/);
      expect(pair).toHaveAttribute('dir', 'ltr');
      const marked = [...container.querySelectorAll('.lang-switch__code[data-current]')];
      expect(marked.map(node => node.textContent)).toEqual([current === 'en' ? 'EN' : 'FA']);
      // Still one link, and the pair sits inside it.
      expect(screen.getAllByRole('link')).toHaveLength(1);
      expect(pair?.closest('a')).toBe(screen.getByRole('link'));
      unmount();
    }
  });

  it('is not a group of two — exactly one link', () => {
    render(<LanguageSwitch current="en" names={NAMES} />);
    expect(screen.getAllByRole('link')).toHaveLength(1);
    expect(screen.queryByRole('group')).toBeNull();
  });

  it('has no axe violations in either language', async () => {
    const en = render(<LanguageSwitch current="en" names={NAMES} />);
    expect(await axe(en.container)).toHaveNoViolations();
    en.unmount();

    const fa = render(<LanguageSwitch current="fa" names={NAMES} />);
    expect(await axe(fa.container)).toHaveNoViolations();
  });
});
