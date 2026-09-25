// src/modules/dashboard/schemas/contact-form.ts
/**
 * The contact editor's contract — the second singleton, and the one with the fields that
 * are not prose. `email`, `press`, `phoneHref`, `lat` and `lng` are FUNCTIONAL: an invalid
 * one does not just read oddly, it breaks a `mailto:`/`tel:` link or draws the site plan's
 * pin in the wrong place. So, unlike every prose field in this module, these keep the exact
 * format constraints `common/schemas/contact.ts`'s write schema already carries — mirrored
 * here rather than imported, because that schema is `.partial()`-shaped for a PATCH body
 * and this one carries user-facing copy for `zodResolver`, and the two must still agree on
 * what they accept (`__tests__/schema-agreement`-style test, one per resource).
 *
 * ─── ONE SUBMIT FOR THE WHOLE RECORD ──────────────────────────────────────────────
 * Same resolved decision as `studio-form.ts`, for the same reason: `/contact` is read as
 * one page, and a partial save could show the new address beside numbers that were never
 * meant to be seen together.
 *
 * ─── PROMPT 23: LISTS, AND NO PICTURES ────────────────────────────────────────────
 * The single Address pair and the Phone / tel-target inputs are REPLACED by three lists —
 * addresses in each language (`{ label, text }`) and one list of phones (`{ display, href }`)
 * — because the owner has two studios and two numbers. Socials gained a URL, and render as
 * links on `/contact` when they have one.
 *
 * The cover and the gallery fields are GONE (decision iii): `/contact` shows no picture any
 * more. Their COLUMNS are untouched — this schema simply no longer carries those keys, and
 * `toContactColumns` no longer writes them, so a save leaves the stored images exactly as
 * they were and the fields can come back with no migration. The same holds for the old
 * `address_*`, `phone` and `phone_href` columns.
 */
import { z } from 'zod';
import type { ContactRow, ContactUpdate } from '@/common/schemas/contact';
import { requireTranslatedList } from './image';

const PHONE_HREF_PATTERN = /^\+?\d+$/;
const DECIMAL_PATTERN = /^-?\d+(\.\d+)?$/;
/** Persian and Arabic-Indic digits. The database stores Latin digits; `num()` shapes them. */
const NON_LATIN_DIGIT = /[۰-۹٠-٩]/;

const socialFormSchema = z.object({ name: z.string(), handle: z.string(), url: z.string() });
const addressFormSchema = z.object({ label: z.string(), text: z.string() });
const phoneFormSchema = z.object({ display: z.string(), href: z.string() });

type SocialValue = z.infer<typeof socialFormSchema>;
type AddressValue = z.infer<typeof addressFormSchema>;
type PhoneValue = z.infer<typeof phoneFormSchema>;

/** A link on the public page: `''`, or a full http(s) URL — never `javascript:`. */
const isSocialUrl = (value: string) =>
  value === '' || z.url({ protocol: /^https?$/ }).safeParse(value).success;

/**
 * THE LIST RULES, shared by the form and the submission schema so the two cannot disagree.
 *
 * Each issue lands on the LIST's own path (`['phones']`), not on a row's column: a list's
 * `FormMessage` shows only a message at its own path, so an issue at `['phones', 1, 'href']`
 * would disable the save button with nothing on screen saying why. The sentence says which
 * rule failed; the row is the one the editor just typed into.
 */
function requireContactLists(
  values: {
    socialsEn: readonly SocialValue[];
    socialsFa: readonly SocialValue[];
    addressesEn: readonly AddressValue[];
    addressesFa: readonly AddressValue[];
    phones: readonly PhoneValue[];
  },
  ctx: z.RefinementCtx,
): void {
  for (const path of ['addressesEn', 'addressesFa'] as const) {
    if (values[path].some(address => address.text.trim() === '')) {
      ctx.addIssue({
        code: 'custom',
        path: [path],
        message: 'Every address needs its text. Fill it in or remove the empty row.',
      });
    }
  }

  if (
    values.phones.some(phone => phone.display.trim() === '' || !PHONE_HREF_PATTERN.test(phone.href))
  ) {
    ctx.addIssue({
      code: 'custom',
      path: ['phones'],
      message:
        'Every phone needs a number to show and a number to dial, the second in digits only, optionally with a leading +.',
    });
  } else if (values.phones.some(phone => NON_LATIN_DIGIT.test(phone.display))) {
    ctx.addIssue({
      code: 'custom',
      path: ['phones'],
      message:
        'Type the number in Latin digits (0–9). The Persian page shows it in Persian digits.',
    });
  }

  for (const path of ['socialsEn', 'socialsFa'] as const) {
    if (values[path].some(social => !isSocialUrl(social.url))) {
      ctx.addIssue({
        code: 'custom',
        path: [path],
        message: 'A link must be a full address starting with https://, or left empty.',
      });
    }
  }

  requireTranslatedList(values.socialsEn, values.socialsFa, ctx, 'socialsFa', 'socials');
  requireTranslatedList(values.addressesEn, values.addressesFa, ctx, 'addressesFa', 'addresses');
}

/* ────────────────────────────────────────────────────────────────────────────────
   The form schema — carries copy
   ──────────────────────────────────────────────────────────────────────────────── */

export const contactFormSchema = z
  .object({
    postcode: z.string(),
    email: z.email('Enter a valid email address.'),
    // Optional: the contact page hides a blank press line and a blank "Find us" block.
    press: z.union([z.literal(''), z.email('Enter a valid email address.')]),
    lat: z.union([
      z.literal(''),
      z.string().regex(DECIMAL_PATTERN, 'Enter a decimal, e.g. 35.8112.'),
    ]),
    lng: z.union([
      z.literal(''),
      z.string().regex(DECIMAL_PATTERN, 'Enter a decimal, e.g. 51.4383.'),
    ]),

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

    socialsEn: z.array(socialFormSchema),
    socialsFa: z.array(socialFormSchema),

    /** The lists `/contact` renders (prompt 23) — see the header. */
    addressesEn: z.array(addressFormSchema),
    addressesFa: z.array(addressFormSchema),
    phones: z.array(phoneFormSchema),
  })
  .superRefine(requireContactLists);

export type ContactFormValues = z.infer<typeof contactFormSchema>;

export const CONTACT_FORM_FIELDS = [
  'postcode',
  'email',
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
  'socialsEn',
  'socialsFa',
  'addressesEn',
  'addressesFa',
  'phones',
] as const satisfies ReadonlyArray<keyof ContactFormValues>;

export function toContactFormValues(row: ContactRow): ContactFormValues {
  return {
    postcode: row.postcode,
    email: row.email,
    press: row.press,
    lat: row.lat,
    lng: row.lng,
    districtEn: row.districtEn,
    districtFa: row.districtFa,
    cityEn: row.cityEn,
    cityFa: row.cityFa,
    countryEn: row.countryEn,
    countryFa: row.countryFa,
    hoursEn: row.hoursEn,
    hoursFa: row.hoursFa,
    careersEn: row.careersEn,
    careersFa: row.careersFa,
    socialsEn: row.socialsEn,
    socialsFa: row.socialsFa,
    addressesEn: row.addressesEn,
    addressesFa: row.addressesFa,
    phones: row.phones,
  };
}

/* ────────────────────────────────────────────────────────────────────────────────
   The submission schema — carries no copy, same bounds as the form
   ──────────────────────────────────────────────────────────────────────────────── */

export const contactSubmissionSchema = z
  .strictObject({
    postcode: z.string(),
    email: z.email(),
    /**
     * `''` ACCEPTED, as the form schema above and `contactUpdateSchema` accept it. Until
     * prompt 23 this side refused an empty press inbox and empty coordinates while the form
     * let them through, so a record with none — the studio's own card gives none — could not
     * be saved at all: the server answered 422 on three fields the page no longer shows.
     */
    press: z.union([z.literal(''), z.email()]),
    lat: z.union([z.literal(''), z.string().regex(DECIMAL_PATTERN)]),
    lng: z.union([z.literal(''), z.string().regex(DECIMAL_PATTERN)]),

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

    socialsEn: z.array(socialFormSchema.strict()),
    socialsFa: z.array(socialFormSchema.strict()),
    addressesEn: z.array(addressFormSchema.strict()),
    addressesFa: z.array(addressFormSchema.strict()),
    phones: z.array(phoneFormSchema.strict()),
  })
  .superRefine(requireContactLists);

export type ContactSubmission = z.output<typeof contactSubmissionSchema>;

/** The parsed submission -> the write payload. Nothing is copied between locales; see
 *  `project-form.ts`'s `toProjectColumns`. */
export function toContactColumns(input: ContactSubmission): ContactUpdate {
  return {
    postcode: input.postcode,
    email: input.email,
    press: input.press,
    lat: input.lat,
    lng: input.lng,
    districtEn: input.districtEn,
    districtFa: input.districtFa,
    cityEn: input.cityEn,
    cityFa: input.cityFa,
    countryEn: input.countryEn,
    countryFa: input.countryFa,
    hoursEn: input.hoursEn,
    hoursFa: input.hoursFa,
    careersEn: input.careersEn,
    careersFa: input.careersFa,
    socialsEn: input.socialsEn,
    socialsFa: input.socialsFa,
    addressesEn: input.addressesEn,
    addressesFa: input.addressesFa,
    phones: input.phones,
    // No `coverImage`, `coverAlt*`, `gallery*`, `address*`, `phone` or `phoneHref`: the
    // update is partial, so their columns keep what they hold (see the header).
  };
}

/* ────────────────────────────────────────────────────────────────────────────────
   Layout metadata
   ──────────────────────────────────────────────────────────────────────────────── */

export const CONTACT_LOCALE_FIELDS = [
  { label: 'District', en: 'districtEn', fa: 'districtFa', multiline: false },
  { label: 'City', en: 'cityEn', fa: 'cityFa', multiline: false },
  { label: 'Country', en: 'countryEn', fa: 'countryFa', multiline: false },
  { label: 'Hours', en: 'hoursEn', fa: 'hoursFa', multiline: false },
  { label: 'Careers', en: 'careersEn', fa: 'careersFa', multiline: true, rows: 3 },
] as const satisfies ReadonlyArray<{
  label: string;
  en: keyof ContactFormValues;
  fa: keyof ContactFormValues;
  multiline: boolean;
  rows?: number;
  required?: boolean;
}>;
