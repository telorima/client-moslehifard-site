/**
 * `/about` after prompt 23: the lead, ~~the profile with the portrait~~, and a "Team"
 * accordion — and NO contact section, which moved to `/contact`. Since prompt 38 there is no
 * founder block: the founder is the FIRST row of the Co-founders accordion, which therefore
 * always renders.
 *
 * Pinned here: the accordion is a native `<details>`, CLOSED by default, with a name and a
 * role per member in the rendered locale; with no member it is left out entirely; and a
 * member with no photograph shows the shipped placeholder, decorative and not a viewer
 * trigger.
 */
import { render, screen, within } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { getIntl } from '@/common/i18n';
import { PLACEHOLDER_IMAGE_PATH, UNKNOWN_IMAGE_SIZE } from '@/common/constants/uploads';
import type { About } from '@/common/schemas/about';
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

function renderAbout(
  team: readonly TeamMember[],
  locale: 'en' | 'fa' = 'en',
  about: About | null = null,
) {
  return render(<AboutScreen dictionary={getIntl(locale)} about={about} team={team} />);
}

/** A saved record with nothing in it — every field falls back. */
const EMPTY_ABOUT: About = {
  lead: '',
  disciplines: '',
  based: '',
  profileHeading: '',
  name: '',
  role: '',
  bio: [],
  portrait: null,
  cofounders: [],
};

const NIMA: About['cofounders'][number] = {
  name: 'Nima Rahimi',
  role: 'Co-founder, architect',
  bio: ['Nima studied in Tehran.', 'He leads the site work.'],
  image: {
    path: '2026/10/0123456789abcdef0123456789abcdef.jpg',
    alt: 'Nima Rahimi on a site',
    width: 600,
    height: 800,
  },
};

describe('AboutScreen', () => {
  it('renders no contact section — no heading, no tel:, mailto: or Instagram link', () => {
    const { container } = renderAbout([SARA]);

    expect(screen.queryByRole('heading', { name: 'Contact' })).toBeNull();
    expect(container.querySelector('a[href^="tel:"]')).toBeNull();
    expect(container.querySelector('a[href^="mailto:"]')).toBeNull();
    expect(container.querySelector('a[href*="instagram"]')).toBeNull();
    expect(container.querySelector('.cgrid')).toBeNull();
  });

  it('renders the Team accordion CLOSED, after the Co-founders, with each name and role', () => {
    const { container } = renderAbout([SARA, REZA]);

    const details = container.querySelector('details.team:not(.team--cofounders)');
    expect(details).not.toBeNull();
    expect(details).not.toHaveAttribute('open');
    expect(details?.querySelector('summary.team__head')).toHaveTextContent('Team');

    // Directly after the Co-founders block.
    expect(container.querySelector('.team--cofounders')?.nextElementSibling).toBe(details);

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
    const plate = container.querySelector('.team__grid .team__plate');
    expect(plate).not.toHaveClass('team__plate--portrait');
    const img = within(plate as HTMLElement).getByRole('img');
    expect(img).toHaveAttribute('alt', 'Sara Ahmadi at her desk');
    expect(img.getAttribute('src')).not.toContain(encodeURIComponent(PLACEHOLDER_IMAGE_PATH));
  });

  it('renders every photograph SIZED, never `fill`, so a phone can show it whole (prompt 40)', () => {
    // `fill` writes `position: absolute; height: 100%` inline; below 768px `route.css` puts
    // the image back in flow at its own shape, which only a sized image allows.
    const unmeasured: TeamMember = {
      ...SARA,
      id: 3,
      image: { ...SARA.image!, width: null, height: null },
    };
    const { container } = renderAbout([SARA, unmeasured, REZA], 'en', {
      ...EMPTY_ABOUT,
      cofounders: [NIMA],
    });
    const imgs = [...container.querySelectorAll('.team__plate img')];
    expect(imgs.length).toBeGreaterThan(0);
    for (const img of imgs) expect(img.getAttribute('data-nimg')).not.toBe('fill');

    const team = [...container.querySelectorAll('.team__grid .team__plate img')];
    expect(team[0]).toHaveAttribute('width', '800');
    expect(team[1]).toHaveAttribute('width', String(UNKNOWN_IMAGE_SIZE.width));
    // The founder's shipped portrait carries its own pixel size.
    const founder = container.querySelector('.cofounder .team__plate img');
    expect(founder).toHaveAttribute('width', '1537');
    expect(founder).toHaveAttribute('height', '1023');
  });

  it('shows the placeholder for a member with no photograph, decorative', () => {
    const { container } = renderAbout([REZA]);
    const img = container.querySelector('.team__grid .team__plate img');
    expect(img?.getAttribute('src')).toContain(encodeURIComponent(PLACEHOLDER_IMAGE_PATH));
    expect(img).toHaveAttribute('alt', '');
  });

  it('omits the Team accordion entirely with no visible member', () => {
    const { container } = renderAbout([]);
    expect(container.querySelector('details.team:not(.team--cofounders)')).toBeNull();
    expect(screen.queryByText('Team')).toBeNull();
    // The rest of the page is still there.
    expect(container.querySelector('.team--cofounders')).not.toBeNull();
  });

  it('titles the accordion in Persian on /fa', () => {
    const { container } = renderAbout([{ ...REZA, name: 'رضا کریمی' }], 'fa');
    expect(container.querySelector('.team:not(.team--cofounders) summary')).toHaveTextContent(
      'تیم',
    );
    expect(container.querySelector('.team__grid .team__name')).toHaveTextContent('رضا کریمی');
  });

  /* ── Prompt 35: the record, the catalog behind it, and the co-founders ─────────── */

  /* ── Prompt 38: no founder block; the founder is the first co-founder ───────────── */

  const rows = (container: HTMLElement) => [...container.querySelectorAll('.cofounder')];

  it('renders no founder block: no .about-profile and no heading of its own', () => {
    const { container } = renderAbout([], 'en', null);
    expect(container.querySelector('.about-profile')).toBeNull();
    expect(container.querySelector('.person__plate')).toBeNull();
    expect(container.querySelector('.sheet__h')).toBeNull();
    expect(screen.queryByText(getIntl('en').t('about.profile'))).toBeNull();
    // The hero is unchanged.
    expect(container.querySelector('.split .sheet__lead')).not.toBeNull();
  });

  it('renders today’s catalog text, and the founder from the catalog, with no record', () => {
    const { t } = getIntl('en');
    const { container } = renderAbout([], 'en', null);

    expect(container.querySelector('.sheet__lead')).toHaveTextContent(t('about.lead'));
    const sides = [...container.querySelectorAll('.side__p')].map(p => p.textContent);
    expect(sides).toEqual([t('about.disciplineList'), t('ui.tehran')]);

    const [founder] = rows(container);
    expect(founder?.querySelector('.team__name')).toHaveTextContent(t('about.name'));
    expect(founder?.querySelector('.team__role')).toHaveTextContent(t('about.role'));
    const bios = [...(founder?.querySelectorAll('.cofounder__bio .person__bio') ?? [])];
    expect(bios.map(p => p.textContent)).toEqual([t('about.bio1'), t('about.bio2')]);

    const plate = founder?.querySelector('.team__plate');
    expect(plate).toHaveClass('team__plate--portrait');
    const portrait = within(plate as HTMLElement).getByRole('img');
    expect(portrait.getAttribute('src')).toContain(
      encodeURIComponent('/about/mansoureh-moslehi.webp'),
    );
    expect(portrait).toHaveAttribute('alt', t('about.photoAlt'));
  });

  it('renders the same HTML for no record and for a record with every field empty', () => {
    const none = renderAbout([], 'fa', null).container.innerHTML;
    const empty = renderAbout([], 'fa', EMPTY_ABOUT).container.innerHTML;
    expect(empty).toBe(none);
  });

  it('replaces the catalog field by field with what the record holds', () => {
    const { t } = getIntl('en');
    const { container } = renderAbout([], 'en', {
      ...EMPTY_ABOUT,
      lead: 'A new lead.',
      name: 'M. Moslehi Fard',
      bio: ['One.', 'Two.', 'Three.'],
      portrait: {
        path: '2026/10/abcdefabcdefabcdefabcdefabcdefab.jpg',
        alt: 'A new portrait',
        width: null,
        height: null,
      },
    });

    expect(container.querySelector('.sheet__lead')).toHaveTextContent('A new lead.');
    const [founder] = rows(container);
    expect(founder?.querySelector('.team__name')).toHaveTextContent('M. Moslehi Fard');
    // Empty in the record, so still the catalog's.
    expect(founder?.querySelector('.team__role')).toHaveTextContent(t('about.role'));
    const bios = [...(founder?.querySelectorAll('.person__bio') ?? [])];
    expect(bios.map(p => p.textContent)).toEqual(['One.', 'Two.', 'Three.']);
    const portrait = founder?.querySelector('.team__plate img');
    expect(portrait).toHaveAttribute('alt', 'A new portrait');
    expect(portrait?.getAttribute('src')).toContain(
      encodeURIComponent('/api/media/2026/10/abcdefabcdefabcdefabcdefabcdefab.jpg'),
    );
  });

  it('renders the Co-founders section with the founder alone when none is stored', () => {
    const { container } = renderAbout([SARA], 'en', EMPTY_ABOUT);
    expect(container.querySelector('.team--cofounders')).not.toBeNull();
    expect(rows(container)).toHaveLength(1);
  });

  it('renders the Co-founders section CLOSED, before the team: the founder, then the stored', () => {
    const { t } = getIntl('en');
    const { container } = renderAbout([SARA], 'en', { ...EMPTY_ABOUT, cofounders: [NIMA] });

    const section = container.querySelector('details.team--cofounders');
    expect(section).not.toBeNull();
    expect(section).not.toHaveAttribute('open');
    expect(section?.querySelector('summary.team__head')).toHaveTextContent('Co-founders');
    // Directly after the hero, and directly before the team.
    expect(container.querySelector('.split')?.nextElementSibling).toBe(section);
    expect(section?.nextElementSibling).toBe(
      container.querySelector('details.team:not(.team--cofounders)'),
    );

    const [founder, row] = rows(container);
    expect(founder?.querySelector('.team__name')).toHaveTextContent(t('about.name'));
    const img = within(row?.querySelector('.cofounder__figure') as HTMLElement).getByRole('img');
    expect(img).toHaveAttribute('alt', 'Nima Rahimi on a site');
    expect(row?.querySelector('.team__plate')).toHaveClass('team__plate--portrait');
    expect(row?.querySelector('.team__name')).toHaveTextContent('Nima Rahimi');
    expect(row?.querySelector('.team__role')).toHaveTextContent('Co-founder, architect');
    const bio = [...(row?.querySelectorAll('.cofounder__bio .person__bio') ?? [])].map(
      p => p.textContent,
    );
    expect(bio).toEqual(['Nima studied in Tehran.', 'He leads the site work.']);
  });

  it('titles the Co-founders section in Persian, with the placeholder for no photograph', () => {
    const { container } = renderAbout([], 'fa', {
      ...EMPTY_ABOUT,
      cofounders: [{ ...NIMA, name: 'نیما رحیمی', image: null }],
    });
    expect(container.querySelector('.team--cofounders summary')).toHaveTextContent(
      'هم‌بنیان‌گذاران',
    );
    expect(rows(container)[0]?.querySelector('.team__name')).toHaveTextContent(
      getIntl('fa').t('about.name'),
    );
    const img = rows(container)[1]?.querySelector('.cofounder__figure img');
    expect(img?.getAttribute('src')).toContain(encodeURIComponent(PLACEHOLDER_IMAGE_PATH));
    expect(img).toHaveAttribute('alt', '');
  });
});
