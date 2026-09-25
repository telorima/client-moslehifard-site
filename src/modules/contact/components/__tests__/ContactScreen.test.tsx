/**
 * `/contact` after prompt 23: NO picture, and two columns — at the inline start a list with
 * an icon per line (Instagram, the addresses, the phones, the email, in that order), at the
 * inline end the form.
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
            { label: 'آتلیه معماری', text: 'تهران، تجریش' },
            { label: 'آتلیه هنری', text: 'تهران، قیطریه' },
          ]
        : [
            { label: 'Architecture studio', text: 'Tajrish, Tehran' },
            { label: 'Art studio', text: 'Gheytarieh, Tehran' },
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
    expect(section?.children[0]).toHaveClass('clist');
    expect(within(section?.children[1] as HTMLElement).getByTestId('contact-form')).toBe(
      getByTestId('contact-form'),
    );
  });

  it('lists Instagram, the two addresses, the two phones and the email, in that order', () => {
    const { container } = renderContact('en');
    const text = lines(container).map(line => line.querySelector('.clist__v')?.textContent);
    expect(text).toEqual([
      'Instagram @m.moslehifard',
      'Architecture studio: Tajrish, Tehran',
      'Art studio: Gheytarieh, Tehran',
      'Telephone 09124274133',
      'Telephone 021-22730054',
      'Email m.moslehifard@gmail.com',
    ]);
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
      INSTAGRAM,
      'tel:+989124274133',
      'tel:+982122730054',
      'mailto:m.moslehifard@gmail.com',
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
      .slice(1, 3)
      .map(line => line.querySelector('.clist__v')?.textContent);
    expect(addresses).toEqual(['آتلیه معماری: تهران، تجریش', 'آتلیه هنری: تهران، قیطریه']);
  });

  it('shows the phones in Latin digits on /en', () => {
    const { container } = renderContact('en');
    expect(container.querySelector('.clist a[href^="tel:"] bdi')).toHaveTextContent('09124274133');
  });

  it('leaves out a group with no data', () => {
    const { container } = renderContact('en', { socials: [], addresses: [], phones: [] });
    expect(lines(container)).toHaveLength(1);
    expect(container.querySelector('.clist a')).toHaveAttribute(
      'href',
      'mailto:m.moslehifard@gmail.com',
    );
  });

  it('renders a social with no URL as text, not a dead link', () => {
    const { container } = renderContact('en', {
      socials: [{ name: 'Instagram', handle: 'm.moslehifard', url: '' }],
    });
    const first = lines(container)[0];
    expect(first?.querySelector('a')).toBeNull();
    expect(first).toHaveTextContent('@m.moslehifard');
  });
});
