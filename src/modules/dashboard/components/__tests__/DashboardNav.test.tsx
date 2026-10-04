/**
 * `DashboardNav` (prompt 34): the highlighted area follows `usePathname()`, so it moves on a
 * client-side navigation instead of staying on the area of the first page loaded.
 */
import { render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { DashboardNav, type DashboardNavItem } from '../DashboardNav';

let pathname = '/dashboard';
vi.mock('next/navigation', () => ({ usePathname: () => pathname }));

const ITEMS: DashboardNavItem[] = [
  {
    segment: 'projects',
    label: 'Projects',
    table: 'projects',
    available: true,
    href: '/dashboard/projects',
  },
  {
    segment: 'design',
    label: 'Design',
    table: 'design_works',
    available: true,
    href: '/dashboard/design',
  },
  {
    segment: 'studio',
    label: 'Studio',
    table: 'studio',
    available: false,
    href: '/dashboard/studio',
  },
];

const renderNav = () =>
  render(<DashboardNav items={ITEMS} unavailableTitle="Not built yet" unavailableMarker="soon" />);

const current = () =>
  screen.getAllByRole('link').filter(link => link.getAttribute('aria-current') === 'page');

describe('DashboardNav', () => {
  beforeEach(() => {
    pathname = '/dashboard';
  });

  it('highlights the area the URL is in, including a nested page', () => {
    pathname = '/dashboard/design/abc';
    renderNav();
    expect(current().map(link => link.textContent)).toEqual(['Designdesign_works']);
  });

  it('highlights nothing on the overview', () => {
    renderNav();
    expect(current()).toHaveLength(0);
  });

  it('moves the highlight when the path changes', () => {
    pathname = '/dashboard/projects';
    const { rerender } = renderNav();
    expect(screen.getByRole('link', { name: /Projects/ })).toHaveAttribute('aria-current', 'page');

    pathname = '/dashboard/design';
    rerender(
      <DashboardNav items={ITEMS} unavailableTitle="Not built yet" unavailableMarker="soon" />,
    );
    expect(screen.getByRole('link', { name: /Design/ })).toHaveAttribute('aria-current', 'page');
    expect(screen.getByRole('link', { name: /Projects/ })).not.toHaveAttribute('aria-current');
    expect(current()).toHaveLength(1);
  });

  it('renders an unavailable area as inert text, not a link', () => {
    renderNav();
    expect(screen.queryByRole('link', { name: /Studio/ })).not.toBeInTheDocument();
    expect(screen.getByTitle('Not built yet')).toHaveTextContent('soon');
  });
});
