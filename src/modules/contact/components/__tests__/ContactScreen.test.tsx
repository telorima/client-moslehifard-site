/**
 * `/contact` after prompt 23: NO picture, and two columns — at the inline start the details
 * with an icon per line, at the inline end the form. ~~One list: Instagram, the addresses, the
 * phones, the email.~~ Since prompt 38 three labelled groups: Address, Phone (the numbers,
 * then the email), Social networks.
 *
 * The form itself is a client leaf with its own action and provider; it is stubbed here, so
 * this is the screen's markup and nothing below it.
 */
import { render, within } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { getIntl } from '@/common/i18n';
import type { Contact } from '@/common/schemas/contact';

vi.mock('../ContactForm', () => ({ ContactForm: () => <form data-testid="contact-form" /> }));

const { ContactScreen } = await import('../ContactScreen');

const INSTAGRAM = 'https://instagram.com/m.moslehifard';

function contact(locale: 'en' | 'fa', overrides: Partial<Contact> = {}): Contact {
  return {
    postcode: '',
    phone: '',
    phoneHref: '',
    email: 'm.moslehifard@gmail.com',
    press: '',
    lat: '',
    lng: '',
    address: '',
    district: '',
    city: '',
    country: '',
    hours: '',
    careers: '',
    socials: [
      {
        name: locale === 'fa' ? 'اینستاگرام' : 'Instagram',
        handle: '@m.moslehifard',
        url: INSTAGRAM,
      },
    ],
    addresses:
      locale === 'fa'
        ? [
            { label: 'آتلیه معماری', text: 'تهران، تجریش', mapUrl: '', embed: '' },
            { label: 'آتلیه هنری', text: 'تهران، قیطریه', mapUrl: '', embed: '' },
          ]
        : [
            { label: 'Architecture studio', text: 'Tajrish, Tehran', mapUrl: '', embed: '' },
            { label: 'Art studio', text: 'Gheytarieh, Tehran', mapUrl: '', embed: '' },
          ],
    phones: [
      { display: '09124274133', href: '+989124274133' },
      { display: '021-22730054', href: '+982122730054' },
    ],
    // A stored cover and gallery the page must NOT show any more (decision iii).
    cover: {
      path: '2026/09/0123456789abcdef0123456789abcdef.webp',
      alt: 'x',
      width: null,
      height: null,
    },
    gallery: [
      {
        path: '2026/09/abcdefabcdefabcdefabcdefabcdefab.webp',
        alt: 'y',
        width: null,
        height: null,
      },
    ],
    ...overrides,
  };
}

function renderContact(locale: 'en' | 'fa', overrides: Partial<Contact> = {}) {
  return render(
    <ContactScreen contact={contact(locale, overrides)} dictionary={getIntl(locale)} />,
  );
}

const lines = (container: HTMLElement) => [...container.querySelectorAll('.clist > li')];

describe('ContactScreen', () => {
  it('renders no image at all, even with a cover and a gallery stored', () => {
    const { container } = renderContact('en');
    expect(container.querySelector('img')).toBeNull();
    expect(container.querySelector('.band, .cmapwrap, .gband')).toBeNull();
  });

  it('puts the list first and the form after it, in one two-column section', () => {
    const { container, getByTestId } = renderContact('en');
    const section = container.querySelector('section.contact-split');
    expect(section?.children).toHaveLength(2);
    // Prompt 37: the details column wraps the list (and the maps, when there are any).
    expect(section?.children[0]).toHaveClass('contact-split__info');
    expect(section?.children[0]?.firstElementChild).toHaveClass('cgroup');
    expect(within(section?.children[1] as HTMLElement).getByTestId('contact-form')).toBe(
      getByTestId('contact-form'),
    );
  });

  it('lists the two addresses, the two phones, the email and Instagram, in that order', () => {
    const { container } = renderContact('en');
    const text = lines(container).map(line => line.querySelector('.clist__v')?.textContent);
    expect(text).toEqual([
      'Architecture studio: Tajrish, Tehran',
      'Art studio: Gheytarieh, Tehran',
      'Telephone 09124274133',
      'Telephone 021-22730054',
      'Email m.moslehifard@gmail.com',
      'Instagram @m.moslehifard',
    ]);
  });

  /* Prompt 38: three labelled groups. */
  it('heads three groups Address, Telephone, Social networks, each list named by its heading', () => {
    const { container } = renderContact('en');
    const groups = [...container.querySelectorAll('.contact-split__info > .cgroup')];
    expect(groups.map(group => group.querySelector('h2')?.textContent)).toEqual([
      'Address',
      'Telephone',
      'Social networks',
    ]);
    for (const group of groups) {
      const heading = group.querySelector('h2');
      expect(heading).toHaveClass('side__h');
      expect(group.querySelector('ul.clist')).toHaveAttribute('aria-labelledby', heading?.id);
    }
  });

  it('heads the groups in Persian on /fa', () => {
    const { container } = renderContact('fa');
    const headings = [...container.querySelectorAll('.cgroup > h2')].map(h => h.textContent);
    expect(headings).toEqual(['نشانی', 'تلفن', 'شبکه‌های اجتماعی']);
  });

  it('puts the email last in the Phone group', () => {
    const { container } = renderContact('en');
    const phone = container.querySelectorAll('.cgroup')[1];
    const hrefs = [...(phone?.querySelectorAll('a') ?? [])].map(a => a.getAttribute('href'));
    expect(hrefs).toEqual([
      'tel:+989124274133',
      'tel:+982122730054',
      'mailto:m.moslehifard@gmail.com',
    ]);
  });

  it('draws a LinkedIn social with its icon and a visually hidden name', () => {
    const { container } = renderContact('en', {
      socials: [
        { name: 'LinkedIn', handle: 'moslehifard', url: 'https://www.linkedin.com/in/moslehifard' },
        { name: 'Behance', handle: 'moslehifard', url: '' },
      ],
    });
    const social = container.querySelectorAll('.cgroup')[2];
    const [linkedin, other] = [...(social?.querySelectorAll('li') ?? [])];
    expect(linkedin?.querySelectorAll('svg')).toHaveLength(1);
    expect(linkedin?.querySelector('.u-sr')).toHaveTextContent('LinkedIn');
    // A platform with no icon keeps its name visible.
    expect(other?.querySelector('svg')).toBeNull();
    expect(other?.querySelector('.clist__k')).toHaveTextContent('Behance');
  });

  it('gives every line one icon, hidden from assistive technology', () => {
    const { container } = renderContact('en');
    for (const line of lines(container)) {
      const icons = line.querySelectorAll('svg');
      expect(icons).toHaveLength(1);
      expect(icons[0]).toHaveAttribute('aria-hidden', 'true');
    }
  });

  it('links Instagram to its URL in a new tab, and the phones and email to tel: and mailto:', () => {
    const { container } = renderContact('en');
    const hrefs = [...container.querySelectorAll('.clist a')].map(a => a.getAttribute('href'));
    expect(hrefs).toEqual([
      'tel:+989124274133',
      'tel:+982122730054',
      'mailto:m.moslehifard@gmail.com',
      INSTAGRAM,
    ]);

    const instagram = container.querySelector(`a[href="${INSTAGRAM}"]`);
    expect(instagram).toHaveAttribute('target', '_blank');
    expect(instagram).toHaveAttribute('rel', 'noopener noreferrer');
    expect(instagram?.querySelector('.lat')).toHaveTextContent('@m.moslehifard');
  });

  it('shows the phones in PERSIAN digits on /fa, each isolated left-to-right, the href Latin', () => {
    const { container } = renderContact('fa');
    const numbers = [...container.querySelectorAll('.clist a[href^="tel:"] bdi')];
    expect(numbers.map(bdi => bdi.textContent)).toEqual(['۰۹۱۲۴۲۷۴۱۳۳', '۰۲۱-۲۲۷۳۰۰۵۴']);
    for (const bdi of numbers) expect(bdi).toHaveAttribute('dir', 'ltr');
    expect(container.querySelector('.clist a[href^="tel:"]')).toHaveAttribute(
      'href',
      'tel:+989124274133',
    );
  });

  it('reads the addresses on /fa exactly as the owner wrote them', () => {
    const { container } = renderContact('fa');
    const addresses = lines(container)
      .slice(0, 2)
      .map(line => line.querySelector('.clist__v')?.textContent);
    expect(addresses).toEqual(['آتلیه معماری: تهران، تجریش', 'آتلیه هنری: تهران، قیطریه']);
  });

  it('shows the phones in Latin digits on /en', () => {
    const { container } = renderContact('en');
    expect(container.querySelector('.clist a[href^="tel:"] bdi')).toHaveTextContent('09124274133');
  });

  it('leaves out a group with no data, heading and all', () => {
    const { container } = renderContact('en', { socials: [], addresses: [], phones: [] });
    expect(lines(container)).toHaveLength(1);
    expect(container.querySelector('.clist a')).toHaveAttribute(
      'href',
      'mailto:m.moslehifard@gmail.com',
    );
    // The email alone keeps the Phone group; the other two are gone, headings included.
    expect([...container.querySelectorAll('.cgroup > h2')].map(h => h.textContent)).toEqual([
      'Telephone',
    ]);
  });

  it('leaves out the Phone group when there is no phone and no email', () => {
    const { container } = renderContact('en', { phones: [], email: '' });
    expect([...container.querySelectorAll('.cgroup > h2')].map(h => h.textContent)).toEqual([
      'Address',
      'Social networks',
    ]);
  });

  it('renders a social with no URL as text, not a dead link', () => {
    const { container } = renderContact('en', {
      socials: [{ name: 'Instagram', handle: 'm.moslehifard', url: '' }],
    });
    const social = lines(container).at(-1);
    expect(social?.querySelector('a')).toBeNull();
    expect(social).toHaveTextContent('@m.moslehifard');
  });
});

/* Prompt 36: a Google Maps link and an embedded map per address. */
describe('ContactScreen — the address maps', () => {
  const MAP = 'https://maps.app.goo.gl/AbCdEf123';
  const EMBED = 'https://www.google.com/maps/embed?pb=!1m18!1m12';

  const withMaps = (locale: 'en' | 'fa', first: object, second: object = {}) => {
    const base = contact(locale).addresses;
    return renderContact(locale, {
      addresses: [
        { ...base[0]!, ...first },
        { ...base[1]!, ...second },
      ],
    });
  };

  it('renders an address with a map link as a new-tab link with the hidden hint', () => {
    const { container } = withMaps('en', { mapUrl: MAP });
    const link = container.querySelector(`a[href="${MAP}"]`);
    expect(link).not.toBeNull();
    expect(link).toHaveAttribute('target', '_blank');
    expect(link).toHaveAttribute('rel', 'noopener noreferrer');
    expect(link).toHaveTextContent('Tajrish, Tehran');
    expect(link?.querySelector('.u-sr')).toHaveTextContent('(opens Google Maps)');
  });

  it('says the hint in Persian on /fa', () => {
    const { container } = withMaps('fa', { mapUrl: MAP });
    expect(container.querySelector(`a[href="${MAP}"] .u-sr`)).toHaveTextContent(
      '(در نقشهٔ گوگل باز می‌شود)',
    );
  });

  it('shows an iframe with the stored embed, and the q= search for a link-only address', () => {
    const { container } = withMaps('en', { mapUrl: MAP, embed: EMBED }, { mapUrl: MAP });
    const section = container.querySelector('section.cmaps');
    expect(section).not.toBeNull();
    expect(within(section as HTMLElement).getByRole('heading', { name: 'Map' })).toBeVisible();

    const frames = [...container.querySelectorAll('iframe')];
    expect(frames).toHaveLength(2);
    expect(frames[0]).toHaveAttribute('src', EMBED);
    expect(frames[1]).toHaveAttribute(
      'src',
      `https://www.google.com/maps?q=${encodeURIComponent('Gheytarieh, Tehran')}&output=embed`,
    );
    expect(frames[0]).toHaveAttribute('title', 'Architecture studio — Tajrish, Tehran');
    expect(frames[0]).toHaveAttribute('loading', 'lazy');
    expect(frames[0]).toHaveAttribute('referrerpolicy', 'no-referrer-when-downgrade');
    expect(frames[0]).toHaveAttribute('allowfullscreen');
    expect([...container.querySelectorAll('figcaption')].map(c => c.textContent)).toEqual([
      'Architecture studio',
      'Art studio',
    ]);
  });

  it('renders no map section when no address has a link or an embed', () => {
    const { container } = renderContact('en');
    expect(container.querySelector('section.cmaps')).toBeNull();
    expect(container.querySelector('iframe')).toBeNull();
    expect(container.querySelector('.clist a[target="_blank"][href*="goo.gl"]')).toBeNull();
  });

  /* Prompt 37: the maps moved from under the split into the details column. */
  it('puts the maps in the details column, directly under the lists, and nowhere else', () => {
    const { container } = withMaps('en', { embed: EMBED }, { mapUrl: MAP });
    const split = container.querySelector('section.contact-split');
    expect(split?.children).toHaveLength(2);

    const info = split?.children[0];
    expect(info).toHaveClass('contact-split__info');
    expect([...(info?.children ?? [])].map(child => child.className)).toEqual([
      'cgroup',
      'cgroup',
      'cgroup',
      'cmaps',
    ]);
    expect(info?.lastElementChild?.tagName).toBe('SECTION');

    expect(container.querySelectorAll('section.cmaps')).toHaveLength(1);
    expect(container.querySelector('.contact-split ~ section.cmaps')).toBeNull();
    expect(container.querySelector('.sheet > section.cmaps')).toBeNull();
  });

  it('uses one grid class whatever the count — no --two modifier', () => {
    for (const second of [{}, { mapUrl: MAP }]) {
      const { container, unmount } = withMaps('en', { embed: EMBED }, second);
      const grid = container.querySelector('.cmaps__grid');
      expect(grid?.className).toBe('cmaps__grid');
      expect(container.querySelector('[class*="--two"]')).toBeNull();
      unmount();
    }
  });

  it('gives a small map no link of its own — the address text already opens Google Maps', () => {
    const { container } = withMaps('en', { mapUrl: MAP, embed: EMBED });
    expect(container.querySelector('.cmaps a')).toBeNull();
  });
});
