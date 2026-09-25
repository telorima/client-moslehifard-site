// src/modules/dashboard/schemas/team-member-form.ts
/**
 * The "Team" editor's contract (prompt 23). The two-schema shape of every editor here — a
 * form schema with copy for `zodResolver`, a submission schema without it for the action —
 * and the shape of `./fact-label-form` in particular, plus a photograph.
 *
 *  - The NAME is required in both languages: a member with no Persian name would print an
 *    empty caption on `/fa/about` (AGENTS.md, "required means required").
 *  - The ROLE is optional in both. The page prints the name alone when there is none, and a
 *    role in one language only is allowed for the same reason an empty one is.
 *  - The PHOTOGRAPH is optional; its description is required in BOTH languages whenever
 *    there is one — the rule `./image` states for every picture, applied to this form's own
 *    field names (`image`, `imageAltEn`, `imageAltFa`).
 */
import { z } from 'zod';
import type { TeamMemberRow } from '@/common/schemas/team-member';
import { imagePathField } from './image';
import { requiredText } from './shared';

const NAME_MAX = 120;
const ROLE_MAX = 120;

/**
 * "A photograph must be described, in both languages" — `requireAltWithImage`'s rule and
 * its exact sentences, on this form's field names. The messages keep that function's wording
 * so the dashboard's Persian patterns (`i18n/fa.ts`) translate them unchanged.
 */
function requirePhotoAlt(
  values: { image: string; imageAltEn: string; imageAltFa: string },
  ctx: z.RefinementCtx,
): void {
  if (values.image.trim() === '') return;
  if (values.imageAltEn.trim() === '') {
    ctx.addIssue({
      code: 'custom',
      path: ['imageAltEn'],
      message:
        'Describe the photograph in English — a picture with no alt text is invisible to anyone who cannot see it.',
    });
  }
  if (values.imageAltFa.trim() === '') {
    ctx.addIssue({
      code: 'custom',
      path: ['imageAltFa'],
      message:
        'Describe the photograph in Persian. It is not filled in from the English — a Persian screen reader would read out an English sentence.',
    });
  }
}

/* ── The form — carries copy ──────────────────────────────────────────────────── */

export const teamMemberFormSchema = z
  .object({
    nameEn: requiredText('An English name is required.').pipe(
      z.string().max(NAME_MAX, 'Keep a name under 120 characters.'),
    ),
    nameFa: requiredText('A Persian name is required.').pipe(
      z.string().max(NAME_MAX, 'Keep a name under 120 characters.'),
    ),
    roleEn: z.string().max(ROLE_MAX, 'Keep a role under 120 characters.'),
    roleFa: z.string().max(ROLE_MAX, 'Keep a role under 120 characters.'),
    image: imagePathField,
    imageAltEn: z.string(),
    imageAltFa: z.string(),
  })
  .superRefine(requirePhotoAlt);

export type TeamMemberFormValues = z.infer<typeof teamMemberFormSchema>;

export const TEAM_MEMBER_FIELDS = [
  'nameEn',
  'nameFa',
  'roleEn',
  'roleFa',
  'image',
  'imageAltEn',
  'imageAltFa',
] as const satisfies ReadonlyArray<keyof TeamMemberFormValues>;

export const EMPTY_TEAM_MEMBER: TeamMemberFormValues = {
  nameEn: '',
  nameFa: '',
  roleEn: '',
  roleFa: '',
  image: '',
  imageAltEn: '',
  imageAltFa: '',
};

export function toTeamMemberFormValues(row: TeamMemberRow): TeamMemberFormValues {
  return {
    nameEn: row.nameEn,
    nameFa: row.nameFa,
    roleEn: row.roleEn,
    roleFa: row.roleFa,
    // `?? ''` — `imagePath` reads "no photograph" as null, and a controlled input handed
    // `null` mounts uncontrolled.
    image: row.image ?? '',
    imageAltEn: row.imageAltEn,
    imageAltFa: row.imageAltFa,
  };
}

/* ── The submission schemas — carry no copy ───────────────────────────────────── */

const memberFields = {
  nameEn: requiredText('required').pipe(z.string().max(NAME_MAX)),
  nameFa: requiredText('required').pipe(z.string().max(NAME_MAX)),
  roleEn: z.string().max(ROLE_MAX),
  roleFa: z.string().max(ROLE_MAX),
  image: imagePathField,
  imageAltEn: z.string(),
  imageAltFa: z.string(),
};

/**
 * `strictObject` throughout. `sortOrder` and `visible` belong to the drag and the checkbox,
 * each with its own action, so a create carrying either is refused rather than obeyed.
 */
export const teamMemberCreateSubmissionSchema = z
  .strictObject(memberFields)
  .superRefine(requirePhotoAlt);

export const teamMemberUpdateSubmissionSchema = z
  .strictObject({ id: z.number().int().positive(), ...memberFields })
  .superRefine(requirePhotoAlt);

export const teamMemberVisibilitySubmissionSchema = z.strictObject({
  id: z.number().int().positive(),
  visible: z.boolean(),
});
