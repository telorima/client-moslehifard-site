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

/** One studio address — "آتلیه معماری" / "تهران، تجریش". `label` may be empty. */
export const addressSchema = z.object({
  label: z.preprocess(value => value ?? '', looseString),
  text: z.string().min(1),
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
