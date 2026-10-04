// src/modules/dashboard/schemas/about-form.ts
/**
 * The About editor's contract (prompt 35) — one record, `about`, saved as a whole, like
 * `contact`. No create and no delete: the first save INSERTS row 1 (the repository
 * upserts), because a missing row is not an error here — `/about` renders the message
 * catalog until one exists.
 *
 * ─── THE FORM OPENS SHOWING WHAT /about SHOWS ─────────────────────────────────────
 * Prompt 34's rule for the index cards, applied to this page: a stored value that holds
 * anything after a trim wins, otherwise the FALLBACK fills the field — the catalog's
 * wording for that field, in that field's language. The ROUTE computes the fallbacks with
 * `getIntl('en')` / `getIntl('fa')` and hands them down; this file and the client form read
 * no catalog. Persian comes from the Persian catalog, never from the English value. Nothing
 * is written until Save, so saving an untouched form stores the words the page already
 * showed and `/about` does not change.
 *
 * The portrait is NOT defaulted: the shipped file is under `public/`, not an upload, and
 * `imagePathField` accepts only the upload store's pattern. The field shows it as a preview
 * (`ImageUploadField`'s `fallbackPreview`) while the value stays `''`.
 *
 * ─── NOTHING IS REQUIRED BUT WHAT DESCRIBES A PICTURE ─────────────────────────────
 * Every text field may be saved empty, because an empty field is a FALLBACK on the page,
 * never a blank: it shows the catalog's wording in that language. What is required is what
 * `requireAltWithImage` requires everywhere else — a portrait you upload is described in
 * both languages, and so is every co-founder's photograph — plus the co-founder list in
 * Persian beside an English one (`requireTranslatedList`) and a name on every co-founder.
 */
import { z } from 'zod';
import type { AboutRow, AboutWrite, Cofounder } from '@/common/schemas/about';
import { imagePathField, requireTranslatedList, toNullableAlt, toNullablePath } from './image';
import { requiredText } from './shared';

const cofounderFormSchema = z.object({
  name: requiredText('Give every co-founder a name.'),
  role: z.string(),
  bio: z.string(),
  image: imagePathField,
  imageAlt: z.string(),
});

export type CofounderFormValue = z.infer<typeof cofounderFormSchema>;

const FIELDS = {
  leadEn: z.string(),
  leadFa: z.string(),
  disciplinesEn: z.string(),
  disciplinesFa: z.string(),
  basedEn: z.string(),
  basedFa: z.string(),
  profileHeadingEn: z.string(),
  profileHeadingFa: z.string(),
  nameEn: z.string(),
  nameFa: z.string(),
  roleEn: z.string(),
  roleFa: z.string(),
  bioEn: z.string(),
  bioFa: z.string(),
  portraitImage: imagePathField,
  portraitAltEn: z.string(),
  portraitAltFa: z.string(),
  cofoundersEn: z.array(cofounderFormSchema),
  cofoundersFa: z.array(cofounderFormSchema),
};

type AboutValues = { [K in keyof typeof FIELDS]: z.infer<(typeof FIELDS)[K]> };

/**
 * Every picture on this page is described in both languages.
 *
 * The portrait keeps `requireAltWithImage`'s exact sentences (subject "portrait"), so the
 * Persian dashboard's patterns translate them; it cannot call that function, whose keys are
 * `coverImage` / `coverAlt*`. A co-founder's photograph has ONE author — the English list,
 * where the uploader is — so both sides are checked against the ENGLISH row's image by
 * index: the Persian row's own `image` is whatever the last save copied there.
 */
function requireAboutPictures(values: AboutValues, ctx: z.RefinementCtx): void {
  if (values.portraitImage.trim() !== '') {
    if (values.portraitAltEn.trim() === '') {
      ctx.addIssue({
        code: 'custom',
        path: ['portraitAltEn'],
        message:
          'Describe the portrait in English — a picture with no alt text is invisible to anyone who cannot see it.',
      });
    }
    if (values.portraitAltFa.trim() === '') {
      ctx.addIssue({
        code: 'custom',
        path: ['portraitAltFa'],
        message:
          'Describe the portrait in Persian. It is not filled in from the English — a Persian screen reader would read out an English sentence.',
      });
    }
  }

  for (const side of ['cofoundersEn', 'cofoundersFa'] as const) {
    values[side].forEach((cofounder, index) => {
      const image = values.cofoundersEn[index]?.image ?? '';
      if (image.trim() !== '' && cofounder.imageAlt.trim() === '') {
        ctx.addIssue({
          code: 'custom',
          path: [side, index, 'imageAlt'],
          message: `Describe ${cofounder.name.trim() || `co-founder ${index + 1}`}'s portrait — an undescribed photograph is not rendered at all.`,
        });
      }
    });
  }

  requireTranslatedList(
    values.cofoundersEn,
    values.cofoundersFa,
    ctx,
    'cofoundersFa',
    'co-founders',
  );
}

/* ────────────────────────────────────────────────────────────────────────────────
   The form schema and the submission schema — the same fields and the same rules;
   the submission refuses any key the form does not send.
   ──────────────────────────────────────────────────────────────────────────────── */

export const aboutFormSchema = z.object(FIELDS).superRefine(requireAboutPictures);

export type AboutFormValues = z.infer<typeof aboutFormSchema>;

export const aboutSubmissionSchema = z.strictObject(FIELDS).superRefine(requireAboutPictures);

export type AboutSubmission = z.output<typeof aboutSubmissionSchema>;

export const ABOUT_FORM_FIELDS = Object.keys(FIELDS) as ReadonlyArray<keyof AboutFormValues>;

/** Both halves of every translated pair, so neither can be added without the other. */
export const ABOUT_LOCALE_FIELDS = [
  { en: 'leadEn', fa: 'leadFa', label: 'Lead' },
  { en: 'disciplinesEn', fa: 'disciplinesFa', label: 'Disciplines' },
  { en: 'basedEn', fa: 'basedFa', label: 'Based in' },
  { en: 'profileHeadingEn', fa: 'profileHeadingFa', label: 'Profile heading' },
  { en: 'nameEn', fa: 'nameFa', label: 'Name' },
  { en: 'roleEn', fa: 'roleFa', label: 'Role' },
  { en: 'bioEn', fa: 'bioFa', label: 'Biography' },
  { en: 'portraitAltEn', fa: 'portraitAltFa', label: 'Portrait description' },
] as const satisfies ReadonlyArray<{
  en: keyof AboutFormValues;
  fa: keyof AboutFormValues;
  label: string;
}>;

/* ────────────────────────────────────────────────────────────────────────────────
   Defaults
   ──────────────────────────────────────────────────────────────────────────────── */

type TextField = (typeof ABOUT_LOCALE_FIELDS)[number]['en' | 'fa'];

/**
 * What `/about` shows for each text field when the record holds nothing for it, per
 * language — the catalog's `about.*` (and `ui.tehran`), computed by the route. The
 * biography's is `about.bio1`, a blank line, `about.bio2`; the portrait description's is
 * `about.photoAlt`, the shipped portrait's own.
 */
export type AboutFallbacks = Record<TextField, string>;

/** A stored value wins when it holds anything after a trim; otherwise the fallback fills it. */
const storedOr = (stored: string, fallback: string) => (stored.trim() ? stored : fallback);

/** `null` -> `''`: the form holds a path as a string, so a controlled input never flips. */
function toCofounderFormValue(cofounder: Cofounder): CofounderFormValue {
  return { ...cofounder, image: cofounder.image ?? '' };
}

/**
 * The form's starting values: what `/about` shows NOW. See the header — defaults, not a
 * write. The co-founder lists have no fallback; the page shows none until one is added.
 */
export function toAboutFormValues(
  row: AboutRow | null,
  fallbacks: AboutFallbacks,
): AboutFormValues {
  const text = Object.fromEntries(
    ABOUT_LOCALE_FIELDS.flatMap(({ en, fa }) => [
      [en, storedOr(row?.[en] ?? '', fallbacks[en])],
      [fa, storedOr(row?.[fa] ?? '', fallbacks[fa])],
    ]),
  ) as Record<TextField, string>;

  return {
    ...text,
    portraitImage: row?.portraitImage ?? '',
    cofoundersEn: (row?.cofoundersEn ?? []).map(toCofounderFormValue),
    cofoundersFa: (row?.cofoundersFa ?? []).map(toCofounderFormValue),
  };
}

/* ────────────────────────────────────────────────────────────────────────────────
   Form values -> the write
   ──────────────────────────────────────────────────────────────────────────────── */

function toCofounderColumn(cofounder: CofounderFormValue) {
  return {
    name: cofounder.name,
    role: cofounder.role,
    bio: cofounder.bio,
    image: toNullablePath(cofounder.image),
    imageAlt: cofounder.imageAlt,
  };
}

/**
 * The parsed submission -> the upsert. Nothing is copied between locales EXCEPT a
 * co-founder's photograph path, which has one author (the English list) and is written into
 * the Persian list by index — `toStudioColumns`' rule for founders, for the same reason: the
 * two lists must not disagree about WHICH photograph a person has.
 */
export function toAboutColumns(input: AboutSubmission): AboutWrite {
  return {
    leadEn: input.leadEn,
    leadFa: input.leadFa,
    disciplinesEn: input.disciplinesEn,
    disciplinesFa: input.disciplinesFa,
    basedEn: input.basedEn,
    basedFa: input.basedFa,
    profileHeadingEn: input.profileHeadingEn,
    profileHeadingFa: input.profileHeadingFa,
    nameEn: input.nameEn,
    nameFa: input.nameFa,
    roleEn: input.roleEn,
    roleFa: input.roleFa,
    bioEn: input.bioEn,
    bioFa: input.bioFa,
    portraitImage: toNullablePath(input.portraitImage),
    portraitAltEn: toNullableAlt(input.portraitAltEn),
    portraitAltFa: toNullableAlt(input.portraitAltFa),
    cofoundersEn: input.cofoundersEn.map(toCofounderColumn),
    cofoundersFa: input.cofoundersFa.map((cofounder, index) =>
      toCofounderColumn({
        ...cofounder,
        image: input.cofoundersEn[index]?.image ?? cofounder.image,
      }),
    ),
  };
}
