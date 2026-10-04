// src/common/schemas/contact.ts
/**
 * Contracts for the `contact` singleton — the editable CONTENT of the public contact page
 * (`legacy/data/studio.js:165`), not the inbox. The inbox is `./contact-message`.
 *
 * ─── WHICH FIELDS ARE PER-LOCALE ──────────────────────────────────────────────────
 * Mirrored from `legacy/data/studio.fa.js:109`, not guessed. `CONTACT_FA` translates
 * exactly seven fields: `address`, `district`, `city`, `country`, `hours`, `socials` and
 * `careers`. Everything else — the postcode, both phone spellings, both email addresses
 * and the coordinates — is one shared column, because a second copy of an email address is
 * a second value that can drift from the real one.
 *
 * `socials` is per-locale despite being structured data: the Persian layer translates the
 * platform NAMES (`اینستاگرام`, `دیویزاره`) and keeps the handles identical.
 *
 * `careers` is stored even though it was not named in the table sketch this file was built
 * from: it exists in both `CONTACT` and `CONTACT_FA`, and dropping it would lose a
 * paragraph of live Persian copy.
 *
 * ─── PROMPT 23: THE PAGE READS LISTS ───────────────────────────────────────────────
 * The owner has two studios and two numbers, so the page reads `addresses_en` /
 * `addresses_fa` (`{ label, text }[]`, per-locale) and `phones` (`{ display, href }[]`, one
 * list) instead of the single `address_*` and `phone` / `phone_href`, which stay in the
 * table and in the row type, unread by any page. A social gained a `url`. Every one of
 * these is tolerated ABSENT on read — the ban at the foot of AGENTS.md — and pinned per
 * column in `__tests__/contact.test.ts`.
 *
 * ─── PROMPT 36: AN ADDRESS CAN CARRY A MAP ─────────────────────────────────────────
 * Each address item gained `mapUrl` (a Google Maps link to the place; the address text becomes
 * that link on `/contact`) and `embed` (the `src` of Google's "Share → Embed a map" iframe; the
 * page shows that map). Keys INSIDE the JSON items — no column, no migration — and both read as
 * `''` when absent, the `url` precedent above. Per locale like the address itself.
 */
import { z } from 'zod';
import { jsonArray, jsonArrayOfValid, looseString } from './helpers';
import { pickLocale, type Locale } from './locale';
import {
  galleryColumn,
  galleryItemWriteSchema,
  imagePath,
  imagePathWrite,
  toLocaleGallery,
  toLocaleImage,
} from './image';

export const CONTACT_ID = 1;

export const socialSchema = z.object({
  name: looseString,
  handle: looseString,
  /**
   * The profile link (prompt 23). ABSENT from every item stored before it, so `undefined`
   * is normalized to `''` BEFORE validation — `embeddedImageAlt`'s pattern in `./image`.
   * Without it every stored social fails its parse, `jsonArray` drops the list, and the
   * Instagram line leaves `/contact` with the gate green.
   */
  url: z.preprocess(value => value ?? '', looseString),
});

export type Social = z.infer<typeof socialSchema>;

/* ── GOOGLE MAPS (prompt 36) ─────────────────────────────────────────────────────── */

/** The hosts a map LINK may point at: Google Maps itself, and its two short-link domains. */
const GOOGLE_MAPS_HOSTS = new Set([
  'google.com',
  'www.google.com',
  'maps.google.com',
  'goo.gl',
  'maps.app.goo.gl',
]);

/** Every stored embed starts with this — the `src` Google's "Embed a map" code carries. */
export const GOOGLE_MAPS_EMBED_PREFIX = 'https://www.google.com/maps/embed';

const parseUrl = (value: string): URL | null => {
  try {
    return new URL(value);
  } catch {
    return null;
  }
};

/** An https link on one of `GOOGLE_MAPS_HOSTS`. `maps.app.goo.gl/…` is what Share copies. */
export function isGoogleMapsUrl(value: string): boolean {
  const url = parseUrl(value);
  return url !== null && url.protocol === 'https:' && GOOGLE_MAPS_HOSTS.has(url.hostname);
}

/** `https://www.google.com/maps/embed?pb=…` (or `/maps/embed/v1/…`), and nothing else. */
export function isGoogleMapsEmbed(value: string): boolean {
  const url = parseUrl(value);
  return (
    url !== null &&
    value.startsWith(GOOGLE_MAPS_EMBED_PREFIX) &&
    url.origin === 'https://www.google.com' &&
    /^\/maps\/embed(\/|$)/.test(url.pathname)
  );
}

/**
 * What an editor pastes into the embed field, reduced to what is stored: the whole
 * `<iframe src="…" …></iframe>` snippet Google gives becomes its `src` (with `&amp;`
 * decoded); anything else is returned trimmed, to be validated as it is. Never builds a URL.
 */
export function toEmbedSrc(value: string): string {
  const trimmed = value.trim();
  if (!/<iframe\b/i.test(trimmed)) return trimmed;
  const src = /\ssrc\s*=\s*(?:"([^"]*)"|'([^']*)')/i.exec(trimmed);
  return (src?.[1] ?? src?.[2] ?? '').replace(/&amp;/g, '&').trim();
}

/** The map an address shows: its own embed, else a search for its text. */
export function mapEmbedSrc(address: { text: string; embed: string }): string {
  return (
    address.embed ||
    `https://www.google.com/maps?q=${encodeURIComponent(address.text)}&output=embed`
  );
}

/**
 * One studio address — "آتلیه معماری" / "تهران، تجریش". `label` may be empty. `mapUrl` and
 * `embed` (prompt 36) are ABSENT from every item stored before them, so `undefined` reads as
 * `''` BEFORE validation — without it every stored address fails its parse and drops out of
 * `/contact` with the gate green (the ban at the foot of AGENTS.md). Anything that is not a
 * Google Maps link / embed address reads as `''` too, so a row edited outside the dashboard
 * can never put another site's page in the iframe or the link.
 */
export const addressSchema = z.object({
  label: z.preprocess(value => value ?? '', looseString),
  text: z.string().min(1),
  mapUrl: z.preprocess(
    value => (typeof value === 'string' && isGoogleMapsUrl(value) ? value : ''),
    z.string(),
  ),
  embed: z.preprocess(
    value => (typeof value === 'string' && isGoogleMapsEmbed(value) ? value : ''),
    z.string(),
  ),
});

export type Address = z.infer<typeof addressSchema>;

/**
 * One telephone number: `display` as written (Latin digits; `num()` shapes them on `/fa`),
 * `href` the `tel:` target. An item whose target is not dialable is dropped on read — a
 * `tel:` link that dials nothing is worse than no line.
 */
export const phoneSchema = z.object({
  display: z.string().min(1),
  href: z.string().regex(/^\+?\d+$/),
});

export type Phone = z.infer<typeof phoneSchema>;

/* ── READ ─────────────────────────────────────────────────────────────────────── */

export const contactRowSchema = z.object({
  id: z.number(),

  postcode: looseString,
  phone: looseString,
  phoneHref: looseString,
  email: looseString,
  press: looseString,
  /**
   * Strings, matching the column type. The value is an exact decimal someone typed; a
   * float round-trip turns `35.8112` into `35.811199999999999` in a map URL.
   */
  lat: looseString,
  lng: looseString,

  addressEn: looseString,
  addressFa: looseString,
  districtEn: looseString,
  districtFa: looseString,
  cityEn: looseString,
  cityFa: looseString,
  countryEn: looseString,
  countryFa: looseString,
  hoursEn: looseString,
  hoursFa: looseString,
  careersEn: looseString,
  careersFa: looseString,
  socialsEn: jsonArray(socialSchema),
  socialsFa: jsonArray(socialSchema),
  /** Prompt 23 — NULL on the existing row, and per item tolerant. See `jsonArrayOfValid`. */
  addressesEn: jsonArrayOfValid(addressSchema),
  addressesFa: jsonArrayOfValid(addressSchema),
  phones: jsonArrayOfValid(phoneSchema),

  /**
   * PICTURES (prompt 14), which this table had none of.
   *
   * The cover fills the hero band and the first gallery image fills the site-plan slot —
   * two boxes that until this prompt held drawings seeded from CONSTANTS rather than from
   * this record. Every one of these five columns is NULL on the one existing row, and both
   * `imagePath` and `galleryColumn` treat NULL as "no picture" rather than as a parse
   * failure, so the page cannot blank on the migration.
   */
  coverImage: imagePath,
  coverAltEn: looseString,
  coverAltFa: looseString,
  galleryEn: galleryColumn,
  galleryFa: galleryColumn,

  createdAt: z.date(),
  updatedAt: z.date(),
});

export type ContactRow = z.infer<typeof contactRowSchema>;

/* ── LOCALE MAPPER ────────────────────────────────────────────────────────────── */

export function toLocaleContact(row: ContactRow, locale: Locale) {
  return {
    postcode: row.postcode,
    phone: row.phone,
    phoneHref: row.phoneHref,
    email: row.email,
    press: row.press,
    lat: row.lat,
    lng: row.lng,
    address: pickLocale(locale, row.addressEn, row.addressFa),
    district: pickLocale(locale, row.districtEn, row.districtFa),
    city: pickLocale(locale, row.cityEn, row.cityFa),
    country: pickLocale(locale, row.countryEn, row.countryFa),
    hours: pickLocale(locale, row.hoursEn, row.hoursFa),
    careers: pickLocale(locale, row.careersEn, row.careersFa),
    socials: pickLocale(locale, row.socialsEn, row.socialsFa),
    addresses: pickLocale(locale, row.addressesEn, row.addressesFa),
    phones: row.phones,
    cover: toLocaleImage(locale, row.coverImage, row.coverAltEn, row.coverAltFa),
    gallery: toLocaleGallery(locale, row.galleryEn, row.galleryFa),
  };
}

export type Contact = ReturnType<typeof toLocaleContact>;

/* ── WRITE ────────────────────────────────────────────────────────────────────── */

const socialWriteSchema = z.strictObject({
  name: z.string().min(1),
  handle: z.string().min(1),
  /** `''` for a social with no link; otherwise a full http(s) URL. */
  url: z.union([z.literal(''), z.url({ protocol: /^https?$/ })]),
});

const addressWriteSchema = z.strictObject({
  label: z.string(),
  text: z.string().min(1),
  /** `''`, or an https Google Maps link (prompt 36). */
  mapUrl: z.union([
    z.literal(''),
    z.string().refine(isGoogleMapsUrl, 'expected a Google Maps link'),
  ]),
  /** `''`, or a `https://www.google.com/maps/embed…` src — never the iframe snippet. */
  embed: z.union([
    z.literal(''),
    z.string().refine(isGoogleMapsEmbed, 'expected a Google Maps embed address'),
  ]),
});

const phoneWriteSchema = z.strictObject({
  display: z.string().min(1),
  /** Digits and a leading `+` only — it is a `tel:` target, not a display string. */
  href: z.string().regex(/^\+?\d+$/, 'digits only, optionally leading +'),
});

export const contactUpdateSchema = z
  .strictObject({
    postcode: z.string(),
    phone: z.string(),
    /** Digits and a leading `+` only — it is a `tel:` target, not a display string. */
    phoneHref: z.string().regex(/^\+?\d+$/, 'digits only, optionally leading +'),
    email: z.email(),
    /**
     * `press`, `lat` and `lng` may be EMPTY: the studio's own card (public/assets) gives one
     * email and no address, and the contact page hides whatever is blank rather than making
     * an editor invent a second inbox or a coordinate.
     */
    press: z.union([z.literal(''), z.email()]),
    lat: z.union([z.literal(''), z.string().regex(/^-?\d+(\.\d+)?$/, 'expected a decimal')]),
    lng: z.union([z.literal(''), z.string().regex(/^-?\d+(\.\d+)?$/, 'expected a decimal')]),

    addressEn: z.string(),
    addressFa: z.string(),
    districtEn: z.string(),
    districtFa: z.string(),
    cityEn: z.string(),
    cityFa: z.string(),
    countryEn: z.string(),
    countryFa: z.string(),
    hoursEn: z.string(),
    hoursFa: z.string(),
    careersEn: z.string(),
    careersFa: z.string(),
    socialsEn: z.array(socialWriteSchema),
    socialsFa: z.array(socialWriteSchema),
    addressesEn: z.array(addressWriteSchema),
    addressesFa: z.array(addressWriteSchema),
    phones: z.array(phoneWriteSchema),

    /** The same five columns every other content table carries — see `projectCreateSchema`. */
    coverImage: imagePathWrite,
    coverAltEn: z.string().nullable(),
    coverAltFa: z.string().nullable(),
    galleryEn: z.array(galleryItemWriteSchema),
    galleryFa: z.array(galleryItemWriteSchema),
  })
  .partial();

export type ContactUpdate = z.infer<typeof contactUpdateSchema>;

export const contactCreateSchema = contactUpdateSchema.required();

export type ContactCreate = z.infer<typeof contactCreateSchema>;
