/**
 * `/about` after prompt 23: the lead, the profile with the portrait, and under the portrait a
 * "Team" accordion — and NO contact section, which moved to `/contact`.
 *
 * Pinned here: the accordion is a native `<details>`, CLOSED by default, with a name and a
 * role per member in the rendered locale; with no member it is left out entirely; and a
 * member with no photograph shows the shipped placeholder, decorative and not a viewer
 * trigger.
 */
import { render, screen, within } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { getIntl } from '@/common/i18n';
import { PLACEHOLDER_IMAGE_PATH } from '@/common/constants/uploads';
import type { TeamMember } from '@/common/schemas/team-member';
import { AboutScreen } from '../AboutScreen';

const SARA: TeamMember = {
  id: 1,
  name: 'Sara Ahmadi',
  role: 'Architect',
  image: {
    path: '2026/09/0123456789abcdef0123456789abcdef.webp',
    alt: 'Sara Ahmadi at her desk',
    width: 800,
    height: 800,
  },
};
const REZA: TeamMember = { id: 2, name: 'Reza Karimi', role: '', image: null };

function renderAbout(team: readonly TeamMember[], locale: 'en' | 'fa' = 'en') {
  return render(<AboutScreen dictionary={getIntl(locale)} team={team} />);
}

describe('AboutScreen', () => {
  it('renders no contact section — no heading, no tel:, mailto: or Instagram link', () => {
    const { container } = renderAbout([SARA]);

    expect(screen.queryByRole('heading', { name: 'Contact' })).toBeNull();
    expect(container.querySelector('a[href^="tel:"]')).toBeNull();
    expect(container.querySelector('a[href^="mailto:"]')).toBeNull();
    expect(container.querySelector('a[href*="instagram"]')).toBeNull();
    expect(container.querySelector('.cgrid')).toBeNull();
  });

  it('renders the Team accordion CLOSED, after the portrait, with each name and role', () => {
    const { container } = renderAbout([SARA, REZA]);

    const details = container.querySelector('details.team');
    expect(details).not.toBeNull();
    expect(details).not.toHaveAttribute('open');
    expect(details?.querySelector('summary.team__head')).toHaveTextContent('Team');

    // Directly after the profile's person block.
    expect(container.querySelector('.about-profile')?.nextElementSibling).toBe(details);

    const figures = [...(details?.querySelectorAll('figure.team__member') ?? [])];
    expect(figures.map(figure => figure.querySelector('.team__name')?.textContent)).toEqual([
      'Sara Ahmadi',
      'Reza Karimi',
    ]);
    expect(figures[0]?.querySelector('.team__role')).toHaveTextContent('Architect');
    // No role, no empty line for one.
    expect(figures[1]?.querySelector('.team__role')).toBeNull();
  });

  it('renders the member’s photograph with its description, in a square frame', () => {
    const { container } = renderAbout([SARA]);
    const plate = container.querySelector('.team__plate');
    const img = within(plate as HTMLElement).getByRole('img');
    expect(img).toHaveAttribute('alt', 'Sara Ahmadi at her desk');
    expect(img.getAttribute('src')).not.toContain(encodeURIComponent(PLACEHOLDER_IMAGE_PATH));
  });

  it('shows the placeholder for a member with no photograph, decorative', () => {
    const { container } = renderAbout([REZA]);
    const img = container.querySelector('.team__plate img');
    expect(img?.getAttribute('src')).toContain(encodeURIComponent(PLACEHOLDER_IMAGE_PATH));
    expect(img).toHaveAttribute('alt', '');
  });

  it('omits the accordion entirely with no visible member', () => {
    const { container } = renderAbout([]);
    expect(container.querySelector('details')).toBeNull();
    expect(screen.queryByText('Team')).toBeNull();
    // The rest of the page is still there.
    expect(container.querySelector('.about-profile')).not.toBeNull();
  });

  it('titles the accordion in Persian on /fa', () => {
    const { container } = renderAbout([{ ...REZA, name: 'رضا کریمی' }], 'fa');
    expect(container.querySelector('summary.team__head')).toHaveTextContent('تیم');
    expect(container.querySelector('.team__name')).toHaveTextContent('رضا کریمی');
  });
});
