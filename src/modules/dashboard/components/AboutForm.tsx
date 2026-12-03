// src/modules/dashboard/components/AboutForm.tsx
/**
 * The About editor (prompt 35) — everything `/about` shows that is content, in both
 * languages: the introduction, the profile and its portrait, and the co-founders. One
 * record, one form, one submit, like `ContactForm`; the team stays on its own screen.
 *
 * Built from `RecordForm`, `LocaleFieldPair`, `ImageUploadField` and `RepeatableGroupField`,
 * and it reads NO catalog: what `/about` shows today arrives from the route as
 * `fallbacks`, and the form opens filled in with it (see `../schemas/about-form.ts`). The
 * co-founders are edited exactly as `StudioForm` edits the founders — two lists, the
 * photograph uploaded once on the English one and copied to the Persian one by index on
 * save, its description written on both.
 */
'use client';
import { useRouter } from 'next/navigation';
import { zodResolver } from '@hookform/resolvers/zod';
import type { AboutRow } from '@/common/schemas/about';
import { updateAboutAction } from '../actions/about-actions';
import {
  ABOUT_FORM_FIELDS,
  aboutFormSchema,
  toAboutFormValues,
  type AboutFallbacks,
  type AboutFormValues,
} from '../schemas/about-form';
import { RecordForm } from './RecordForm';
import { LocaleFieldPair } from './LocaleFieldPair';
import { ImageUploadField } from './ImageUploadField';
import { RepeatableGroupField } from './RepeatableGroupField';
import { useDashboardIntl } from '../i18n/DashboardIntlProvider';

/** The shipped portrait `/about` shows until one is uploaded (`AboutScreen`'s `PORTRAIT_PATH`). */
const BUILT_IN_PORTRAIT = '/about/mansoureh-moslehi.webp';

/** `studio.founders`' columns without `born`; `imageAlt` is on both sides, the photo is not.
 *  Since prompt 37 the biography spans the row and is eight rows tall: a real paragraph box. */
const COFOUNDER_COLUMNS = [
  { key: 'name', label: 'Name' },
  { key: 'role', label: 'Role' },
  { key: 'bio', label: 'Biography', multiline: true, wide: true, rows: 8 },
  { key: 'imageAlt', label: 'Portrait description' },
] as const;

/** Every key the schema requires, so an appended co-founder is a complete row. */
const EMPTY_COFOUNDER = { name: '', role: '', bio: '', image: '', imageAlt: '' };

export interface AboutFormProps {
  /** `null` until the first save — the form then opens from `fallbacks` alone. */
  about: AboutRow | null;
  /** What `/about` shows for each text field today, per language, from the route. */
  fallbacks: AboutFallbacks;
}

export function AboutForm({ about, fallbacks }: AboutFormProps) {
  const router = useRouter();
  const { tr } = useDashboardIntl();

  return (
    <div className="flex max-w-[64rem] flex-col gap-8">
      <header className="flex flex-col gap-1">
        <h1 className="text-fs-xl tracking-tight-kavan text-t-hi uppercase">{tr('About')}</h1>
        <p className="text-fs-xs tracking-mid-kavan text-t-lo uppercase">
          about · {tr('one record, saved as a whole')}
        </p>
        <p className="text-fs-xs tracking-flat-kavan text-t-xlo">
          {tr(
            'The fields start with what /about shows now, each language from its own: nothing is copied from the English into the Persian. A field left empty shows the built-in wording again. The team is edited under Team.',
          )}
        </p>
      </header>

      <RecordForm<AboutFormValues, void>
        resolver={zodResolver(aboutFormSchema)}
        defaultValues={toAboutFormValues(about, fallbacks)}
        fields={ABOUT_FORM_FIELDS}
        submitLabel={tr('Save changes')}
        successMessage={tr('Saved. /about already shows it, in both languages.')}
        resetToSubmitted
        // With no row yet the form is a CREATE seeded with valid defaults (what /about shows),
        // so it is never dirty until something is typed — and saving it unchanged, which
        // stores exactly what the page shows, must still be possible.
        allowPristine={about === null}
        onSave={values => updateAboutAction(values)}
        onSaved={() => router.refresh()}
      >
        <section className="flex flex-col gap-6">
          <h2 className="text-fs-xs tracking-mid-kavan text-t-lo uppercase">
            {tr('Introduction')}
          </h2>
          <LocaleFieldPair<AboutFormValues>
            label={tr('Lead')}
            en="leadEn"
            fa="leadFa"
            multiline
            rows={4}
            description={tr('The large paragraph at the top of the page.')}
          />
          <LocaleFieldPair<AboutFormValues>
            label={tr('Disciplines')}
            en="disciplinesEn"
            fa="disciplinesFa"
          />
          <LocaleFieldPair<AboutFormValues> label={tr('Based in')} en="basedEn" fa="basedFa" />
        </section>

        <section className="flex flex-col gap-6 border-t border-rule pt-8">
          {/* Prompt 38: the founder renders as the first co-founder on /about, so her section
              says so, and the profile heading (kept, with its column) says it is not shown. */}
          <h2 className="text-fs-xs tracking-mid-kavan text-t-lo uppercase">
            {tr('Founder — shown first under Co-founders')}
          </h2>
          <LocaleFieldPair<AboutFormValues>
            label={tr('Profile heading')}
            en="profileHeadingEn"
            fa="profileHeadingFa"
            description={tr('Not shown on the page since the founder moved into Co-founders.')}
          />
          <LocaleFieldPair<AboutFormValues> label={tr('Name')} en="nameEn" fa="nameFa" />
          <LocaleFieldPair<AboutFormValues> label={tr('Role')} en="roleEn" fa="roleFa" />
          <LocaleFieldPair<AboutFormValues>
            label={tr('Biography')}
            en="bioEn"
            fa="bioFa"
            multiline
            rows={8}
            description={tr('Separate paragraphs with an empty line.')}
          />

          <ImageUploadField<AboutFormValues>
            name="portraitImage"
            label={tr('Portrait')}
            itemLabel={tr('portrait')}
            fallbackPreview={{
              src: BUILT_IN_PORTRAIT,
              label: tr('Built-in portrait — shown until you upload one'),
            }}
            description={tr(
              'Shown beside the profile, cropped to its frame from the centre. A click on it opens the photograph whole.',
            )}
          />
          <LocaleFieldPair<AboutFormValues>
            label={tr('Portrait description')}
            en="portraitAltEn"
            fa="portraitAltFa"
            requiredWithImage="portraitImage"
            description={tr(
              'What the portrait shows — read aloud in place of it. Change it when you upload a new one. Required once there is an uploaded portrait.',
            )}
          />
        </section>

        <section className="flex flex-col gap-6 border-t border-rule pt-8">
          <div className="flex flex-col gap-1">
            <h2 className="text-fs-xs tracking-mid-kavan text-t-lo uppercase">
              {tr('Co-founders')}
            </h2>
            <p className="text-fs-xs tracking-flat-kavan text-t-xlo">
              {tr(
                'Shown on /about in a closed “Co-founders” section above the team, in this order. A co-founder’s photograph is uploaded once, on the English list.',
              )}
            </p>
          </div>
          {/* Stacked, English above Persian (prompt 37), so each list is the form's width. */}
          <div className="flex flex-col gap-4">
            <RepeatableGroupField<AboutFormValues>
              name="cofoundersEn"
              label={tr('Co-founders · English')}
              columns={COFOUNDER_COLUMNS}
              emptyRow={EMPTY_COFOUNDER}
              itemLabel={tr('Co-founder')}
              // The uploader lives on this side only; the save copies the path across.
              imageKey="image"
              imageLabel={tr('Photograph')}
              imageAltKey="imageAlt"
            />
            <RepeatableGroupField<AboutFormValues>
              name="cofoundersFa"
              label={tr('Co-founders · Persian')}
              columns={COFOUNDER_COLUMNS}
              emptyRow={EMPTY_COFOUNDER}
              itemLabel={tr('Co-founder')}
              // No `imageKey`: the photograph has one author. Its description is per-locale.
              imageAltKey="imageAlt"
              dir="rtl"
              lang="fa"
            />
          </div>
        </section>
      </RecordForm>
    </div>
  );
}
