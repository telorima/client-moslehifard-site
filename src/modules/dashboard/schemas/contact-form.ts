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
 * ─── PROMPT 24: NOTHING THE PAGE DOES NOT SHOW ────────────────────────────────────
 * The "Not shown on /contact" section is gone, and with it every key it edited: `postcode`,
 * `press`, `lat`, `lng`, and the `district`, `city`, `country`, `hours` and `careers` pairs.
 * Removed the way prompt 23 removed the cover and the gallery: this schema no longer carries
 * those keys, the submission's `strictObject` refuses them, and `toContactColumns` does not
 * write them — so a save leaves every one of those COLUMNS exactly as it is, and the fields
 * can come back with no migration. Nothing on the public site reads them (`ContactScreen`
 * stopped in prompt 23).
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
 *
 * ─── PROMPT 36: A MAP PER ADDRESS ─────────────────────────────────────────────────
 * An address row gained `mapUrl` (a Google Maps link — `maps.app.goo.gl/…`, what Share copies)
 * and `embed` (Google's "Share → Embed a map"). The embed field takes either the `src` or the
 * WHOLE `<iframe …>` snippet: `toEmbedSrc` reduces a snippet to its `src` in the row schema,
 * BEFORE validation and before the submit, so what is stored is only ever a
 * `https://www.google.com/maps/embed…` address. Both may be empty.
 */
import { z } from 'zod';
import {
  isGoogleMapsEmbed,
  isGoogleMapsUrl,
  toEmbedSrc,
  type ContactRow,
  type ContactUpdate,
} from '@/common/schemas/contact';
import { requireTranslatedList } from './image';

const PHONE_HREF_PATTERN = /^\+?\d+$/;
/** Persian and Arabic-Indic digits. The database stores Latin digits; `num()` shapes them. */
const NON_LATIN_DIGIT = /[۰-۹٠-٩]/;

const socialFormSchema = z.object({ name: z.string(), handle: z.string(), url: z.string() });
/** `mapUrl` trimmed, `embed` reduced from a pasted `<iframe>` snippet to its `src`. */
const addressFormSchema = z.object({
  label: z.string(),
  text: z.string(),
  mapUrl: z.string().transform(value => value.trim()),
  embed: z.string().transform(toEmbedSrc),
});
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
    if (values[path].some(address => address.mapUrl !== '' && !isGoogleMapsUrl(address.mapUrl))) {
      ctx.addIssue({
        code: 'custom',
        path: [path],
        message:
          'A map link must be a Google Maps link starting with https:// (google.com/maps, maps.app.goo.gl or goo.gl), or left empty.',
      });
    }
    if (values[path].some(address => address.embed !== '' && !isGoogleMapsEmbed(address.embed))) {
      ctx.addIssue({
        code: 'custom',
        path: [path],
        message:
          'A map embed must be the code from Google Maps (Share → Embed a map) or its https://www.google.com/maps/embed address, or left empty.',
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
    email: z.email('Enter a valid email address.'),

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
  'email',
  'socialsEn',
  'socialsFa',
  'addressesEn',
  'addressesFa',
  'phones',
] as const satisfies ReadonlyArray<keyof ContactFormValues>;

export function toContactFormValues(row: ContactRow): ContactFormValues {
  return {
    email: row.email,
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
    email: z.email(),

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
    email: input.email,
    socialsEn: input.socialsEn,
    socialsFa: input.socialsFa,
    addressesEn: input.addressesEn,
    addressesFa: input.addressesFa,
    phones: input.phones,
    // No `coverImage`, `coverAlt*`, `gallery*`, `address*`, `phone` or `phoneHref` (prompt
    // 23), and no `postcode`, `press`, `lat`, `lng`, `district*`, `city*`, `country*`,
    // `hours*` or `careers*` (prompt 24): the update is partial, so their columns keep what
    // they hold (see the header).
  };
}
