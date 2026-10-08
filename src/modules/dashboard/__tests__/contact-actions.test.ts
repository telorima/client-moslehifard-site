// @vitest-environment node
/** The one write to the `contact` singleton. Same shape as `studio-actions.test.ts`. */
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { CACHE_TAGS } from '@/common/services/cache-tags';
import type { ContactRow } from '@/common/schemas/contact';

const updateTag = vi.fn();
const updateContact = vi.fn();
const readSession = vi.fn();

vi.mock('next/cache', () => ({ updateTag: (...args: unknown[]) => updateTag(...args) }));
vi.mock('@/common/services/contact-service', () => ({
  updateContact: (...args: unknown[]) => updateContact(...args),
}));
vi.mock('@/common/services/session', () => ({ readSession: () => readSession() }));

const { updateContactAction } = await import('../actions/contact-actions');

/**
 * What the form sends since prompt 24: the email and the three lists. The postcode, the press
 * inbox, the coordinates and the district / city / country / hours / careers pairs left with
 * the "Not shown on /contact" section, and `strictObject` now REFUSES them.
 */
const VALID = {
  email: 'studio@example.com',
  socialsEn: [{ name: 'Instagram', handle: '@kavan', url: 'https://instagram.com/kavan' }],
  // Populated on both sides since prompt 14: `requireTranslatedList` refuses an English
  // list beside an empty Persian one, where `fallbackList` used to copy it across.
  socialsFa: [{ name: 'اینستاگرام', handle: '@kavan', url: 'https://instagram.com/kavan' }],
  // The lists `/contact` renders since prompt 23. The single address, the phone pair, the
  // cover and the gallery are no longer on the form; `strictObject` now REFUSES them.
  addressesEn: [
    { label: 'Architecture studio', text: 'Tajrish, Tehran', mapUrl: '', embed: '' },
    { label: 'Art studio', text: 'Gheytarieh, Tehran', mapUrl: '', embed: '' },
  ],
  addressesFa: [
    { label: 'آتلیه معماری', text: 'تهران، تجریش', mapUrl: '', embed: '' },
    { label: 'آتلیه هنری', text: 'تهران، قیطریه', mapUrl: '', embed: '' },
  ],
  phones: [
    { display: '09124274133', href: '+989124274133' },
    { display: '021-22730054', href: '+982122730054' },
  ],
};

const row = (overrides: Partial<ContactRow> = {}): ContactRow =>
  ({
    id: 1,
    postcode: '19899',
    phone: '+98 21 000 0000',
    phoneHref: '982100000000',
    email: 'studio@example.com',
    press: 'press@example.com',
    lat: '35.8112',
    lng: '51.4383',
    addressEn: '',
    addressFa: '',
    districtEn: '',
    districtFa: '',
    cityEn: '',
    cityFa: '',
    countryEn: '',
    countryFa: '',
    hoursEn: '',
    hoursFa: '',
    careersEn: '',
    careersFa: '',
    socialsEn: [],
    socialsFa: [],
    createdAt: new Date('2024-01-01'),
    updatedAt: new Date('2024-01-01'),
    ...overrides,
  }) as ContactRow;

beforeEach(() => {
  vi.clearAllMocks();
  readSession.mockResolvedValue({ status: 'valid', session: { sub: 'admin', iat: 0, exp: 0 } });
  updateContact.mockResolvedValue(row());
});

it('refuses an unauthenticated save with 401 and touches nothing', async () => {
  readSession.mockResolvedValue({ status: 'anonymous' });

  const result = await updateContactAction(VALID);

  expect(result).toEqual({ ok: false, status: 401 });
  expect(updateContact).not.toHaveBeenCalled();
  expect(updateTag).not.toHaveBeenCalled();
});

it('rejects a malformed email rather than storing it', async () => {
  const result = await updateContactAction({ ...VALID, email: 'not an email' });
  expect(result.ok).toBe(false);
  expect(updateContact).not.toHaveBeenCalled();
});

it('rejects a phone whose dial number is not digits-only, on the list', async () => {
  const result = await updateContactAction({
    ...VALID,
    phones: [{ display: '021-22730054', href: '+98 21 2273 0054' }],
  });
  expect(result).toEqual({
    ok: false,
    status: 422,
    body: { phones: [expect.stringContaining('digits only')] },
  });
  expect(updateContact).not.toHaveBeenCalled();
});

/**
 * ~~duplicates an empty Persian address from the English one~~ REVERSED IN PROMPT 14. The
 * district pair this case used went with the "Not shown on /contact" section in prompt 24;
 * the list it still guards is the socials.
 */
it('stores the Persian socials exactly as sent rather than filling them from the English', async () => {
  await updateContactAction(VALID);
  const [payload] = updateContact.mock.calls[0] as [Record<string, unknown>];
  expect(payload.socialsFa).toEqual(VALID.socialsFa);
});

it('REFUSES an English socials list beside an empty Persian one', async () => {
  const result = await updateContactAction({ ...VALID, socialsFa: [] });

  expect(result).toEqual({
    ok: false,
    status: 422,
    body: expect.objectContaining({ socialsFa: expect.any(Array) }),
  });
  expect(updateContact).not.toHaveBeenCalled();
});

it('saves and purges only the contact tag', async () => {
  const result = await updateContactAction(VALID);

  expect(result).toEqual({ ok: true, data: undefined });
  expect(updateTag).toHaveBeenCalledWith(CACHE_TAGS.contact);
  expect(updateTag).toHaveBeenCalledTimes(1);
});

it('answers 404 rather than a false success when the database has not been seeded', async () => {
  updateContact.mockResolvedValue(null);

  const result = await updateContactAction(VALID);

  expect(result).toEqual({ ok: false, status: 404 });
  expect(updateTag).not.toHaveBeenCalled();
});

/* ── Prompt 23: the address and phone lists, the social URL ─────────────────────── */

describe('the lists /contact renders (prompt 23)', () => {
  it('stores both address lists, the phones and the social URL as given', async () => {
    await updateContactAction(VALID);
    const [payload] = updateContact.mock.calls[0] as [Record<string, unknown>];

    expect(payload.addressesEn).toEqual(VALID.addressesEn);
    expect(payload.addressesFa).toEqual(VALID.addressesFa);
    expect(payload.phones).toEqual(VALID.phones);
    expect(payload.socialsEn).toEqual(VALID.socialsEn);
  });

  it('writes NONE of the columns the form stopped carrying, so they keep what they hold', async () => {
    await updateContactAction(VALID);
    const [payload] = updateContact.mock.calls[0] as [Record<string, unknown>];

    for (const key of [
      'coverImage',
      'coverAltEn',
      'coverAltFa',
      'galleryEn',
      'galleryFa',
      'addressEn',
      'addressFa',
      'phone',
      'phoneHref',
      // Prompt 24: the "Not shown on /contact" section.
      'postcode',
      'press',
      'lat',
      'lng',
      'districtEn',
      'districtFa',
      'cityEn',
      'cityFa',
      'countryEn',
      'countryFa',
      'hoursEn',
      'hoursFa',
      'careersEn',
      'careersFa',
    ]) {
      expect(payload).not.toHaveProperty(key);
    }
  });

  it('refuses the removed fields rather than obeying them', async () => {
    for (const extra of [
      { coverImage: '' },
      { gallery: [] },
      { phoneHref: '+98' },
      // Prompt 24 — refused, not silently ignored: a save leaves those columns alone.
      { postcode: '19899' },
      { press: '' },
      { lat: '35.8112' },
      { districtEn: 'Tajrish' },
      { hoursFa: '' },
      { careersEn: '' },
    ]) {
      const result = await updateContactAction({ ...VALID, ...extra });
      expect(result).toMatchObject({ ok: false, status: 422 });
    }
    expect(updateContact).not.toHaveBeenCalled();
  });

  it('REFUSES an English address list beside an empty Persian one', async () => {
    const result = await updateContactAction({ ...VALID, addressesFa: [] });
    expect(result).toEqual({
      ok: false,
      status: 422,
      body: { addressesFa: [expect.stringContaining('addresses')] },
    });
  });

  it('refuses an address with no text, and accepts one with no label', async () => {
    const empty = await updateContactAction({
      ...VALID,
      addressesEn: [{ label: 'Studio', text: '  ', mapUrl: '', embed: '' }],
    });
    expect(empty).toMatchObject({
      ok: false,
      status: 422,
      body: { addressesEn: expect.any(Array) },
    });

    const unlabelled = await updateContactAction({
      ...VALID,
      addressesEn: [{ label: '', text: 'Tajrish, Tehran', mapUrl: '', embed: '' }],
    });
    expect(unlabelled).toEqual({ ok: true, data: undefined });
  });

  it('refuses Persian digits in a phone’s display — they are stored Latin', async () => {
    const result = await updateContactAction({
      ...VALID,
      phones: [{ display: '۰۹۱۲۴۲۷۴۱۳۳', href: '+989124274133' }],
    });
    expect(result).toMatchObject({ ok: false, status: 422, body: { phones: expect.any(Array) } });
  });

  it('refuses a key a list item does not have', async () => {
    const result = await updateContactAction({
      ...VALID,
      phones: [{ display: '09124274133', href: '+989124274133', note: 'mobile' }],
    });
    expect(result).toMatchObject({ ok: false, status: 422 });
  });

  it('refuses a social link that is not http(s), and accepts an empty one', async () => {
    const script = await updateContactAction({
      ...VALID,
      socialsEn: [{ name: 'Instagram', handle: '@kavan', url: 'javascript:alert(1)' }],
    });
    expect(script).toMatchObject({
      ok: false,
      status: 422,
      body: { socialsEn: expect.any(Array) },
    });

    const none = await updateContactAction({
      ...VALID,
      socialsEn: [{ name: 'Instagram', handle: '@kavan', url: '' }],
    });
    expect(none).toEqual({ ok: true, data: undefined });
  });
});
