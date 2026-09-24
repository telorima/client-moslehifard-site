/**
 * THE LANGUAGE BUTTON: one link, naming the language it goes to (prompt 20).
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
    expect(link).toHaveTextContent('FA');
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
    expect(link).toHaveTextContent('EN');
    expect(link).toHaveAttribute('href', '/projects');
    expect(link).toHaveAttribute('data-locale', 'en');
    expect(link).toHaveAttribute('hreflang', 'en');
    expect(link).toHaveAttribute('lang', 'en');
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
