// src/modules/dashboard/components/MediaForm.tsx
/**
 * The media editor. One form, both languages, create and edit — same shape as
 * `DesignWorkForm`, with one addition: the related-project field.
 *
 * ─── `projectOptions` IS A PROP, NOT A FETCH ──────────────────────────────────────
 * This is a `'use client'` form and `project-service` is `server-only`, so the options
 * cannot be read here. The owning ROUTE — a Server Component — calls `listProjectRows()`
 * once and passes the (slug, title) pairs down. See `schemas/media-form.ts` for why the
 * field is a select at all.
 *
 * ─── TOP TO BOTTOM (prompt 24) ────────────────────────────────────────────────────
 * Slug; Filters (kind, year as seeded) and the related project after them; Title, Blurb,
 * then media's prose — Excerpt and Context (D4: media has no description column, and these
 * are prose, not facts); Facts; Photographs. ~~Outlet, author and the free-text "Other
 * facts"~~ are gone from the form: the first two are fact rows since migration 0008.
 * Prompt 26 put Videos between Facts and Photographs. Prompt 28 added Page layout, last
 * (`DetailLayoutField`).
 */
'use client';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { zodResolver } from '@hookform/resolvers/zod';
import type { Path } from 'react-hook-form';
import { FormInput, FormSelect } from '@/common/components/form';
import type { TaxonomyTermRow } from '@/common/schemas/taxonomy';
import type { FactLabelRow } from '@/common/schemas/fact-label';
import type { FilterAxisRow } from '@/common/schemas/filter-axis';
import type { MediaRow } from '@/common/schemas/media';
import type { MediaSectionKey } from '@/common/schemas/detail-layout';
import { createMediaAction, deleteMediaAction, updateMediaAction } from '../actions/media-actions';
import {
  EMPTY_MEDIA_FORM,
  MEDIA_FORM_FIELDS,
  MEDIA_LOCALE_FIELDS,
  NO_RELATED_PROJECT,
  mediaFormSchema,
  toMediaFormValues,
  type MediaFormValues,
} from '../schemas/media-form';
import { filterFieldName, newFilterFormValues, requireFilters } from '../schemas/filters-form';
import { RecordForm, RecordFormCancel } from './RecordForm';
import { LocaleFieldPair } from './LocaleFieldPair';
import { ImageUploadField } from './ImageUploadField';
import { GalleryField } from './GalleryField';
import { VideoListField } from './VideoListField';
import { DetailLayoutField } from './DetailLayoutField';
import { ShowCoverField } from './ShowCoverField';
import { CreditRowsField } from './CreditRowsField';
import { FilterAxisFields } from './FilterAxisFields';
import { DeleteRecordDialog } from './DeleteRecordDialog';
import { useDashboardIntl } from '../i18n/DashboardIntlProvider';

const LIST_PATH = '/dashboard/media';

export interface MediaProjectOption {
  slug: string;
  titleEn: string;
}

export interface MediaFormProps {
  /** Absent on the create screen. */
  media?: MediaRow;
  projectOptions: readonly MediaProjectOption[];
  /**
   * Every media term, read from `taxonomy_terms` by the ROUTE and passed in — a client form
   * cannot import a `server-only` service. See `ProjectForm` for the full note.
   */
  terms: readonly TaxonomyTermRow[];
  /** Every media AXIS, hidden ones included, read by the ROUTE (prompt 24). See `ProjectForm`. */
  axes: readonly FilterAxisRow[];
  /**
   * Every fact label, hidden ones included, read by the ROUTE (prompt 21) — a client form
   * cannot import a `server-only` service. The facts section's selects offer them.
   */
  factLabels: readonly FactLabelRow[];
}

export function MediaForm({ media, projectOptions, terms, axes, factLabels }: MediaFormProps) {
  const router = useRouter();
  const intl = useDashboardIntl();
  const { tr, isRTL } = intl;
  const editing = media !== undefined;
  // The record's own title in the interface language, falling back to the other one.
  const recordTitle = editing
    ? (isRTL ? media.titleFa || media.titleEn : media.titleEn) || media.slug
    : '';

  // Filter values carried through, a new record's required axes pre-filled — see `ProjectForm`.
  const defaultValues: MediaFormValues = media
    ? toMediaFormValues(media, axes)
    : {
        ...EMPTY_MEDIA_FORM,
        filters: newFilterFormValues(
          axes,
          key => terms.find(term => term.axis === key && term.visible)?.value,
        ),
      };
  const fields: Path<MediaFormValues>[] = [
    ...MEDIA_FORM_FIELDS,
    ...axes.map(axis => filterFieldName(axis)),
  ];

  const relatedProjectOptions = [
    { value: NO_RELATED_PROJECT, label: tr('— No related project —') },
    ...projectOptions.map(project => ({
      value: project.slug,
      label: project.titleEn || project.slug,
    })),
  ];

  return (
    <div className="flex max-w-[64rem] flex-col gap-8">
      <header className="flex flex-col gap-1">
        <h1 className="text-fs-xl tracking-tight-kavan text-t-hi uppercase">
          {editing ? recordTitle : tr('New media entry')}
        </h1>
        <p className="text-fs-xs tracking-mid-kavan text-t-lo uppercase">
          {editing ? `media · id ${media.id}` : `media · ${tr('new record')}`}
        </p>
      </header>

      <RecordForm<MediaFormValues, { slug: string }>
        resolver={zodResolver(
          mediaFormSchema.superRefine(
            requireFilters(axes, axis => (isRTL && axis.labelFa.trim()) || axis.labelEn),
          ),
        )}
        defaultValues={defaultValues}
        fields={fields}
        submitLabel={editing ? tr('Save changes') : tr('Create media entry')}
        successMessage={
          editing ? tr('Saved. The public site is already showing it.') : tr('Media entry created.')
        }
        allowPristine={!editing}
        resetToSubmitted={editing}
        onSave={values =>
          editing ? updateMediaAction(media.id, values) : createMediaAction(values)
        }
        onSaved={data => {
          if (!editing) {
            router.replace(`${LIST_PATH}/${data.slug}`);
            router.refresh();
            return;
          }
          if (data.slug !== media.slug) router.replace(`${LIST_PATH}/${data.slug}`);
          router.refresh();
        }}
        actions={
          <>
            <RecordFormCancel>
              <Link href={LIST_PATH}>{tr('Cancel')}</Link>
            </RecordFormCancel>
            {editing && (
              <DeleteRecordDialog
                recordName={recordTitle}
                recordKind={tr('media entry')}
                onConfirm={() => deleteMediaAction(media.id)}
                onDeleted={() => {
                  router.replace(LIST_PATH);
                  router.refresh();
                }}
              />
            )}
          </>
        }
      >
        <section className="flex flex-col gap-5">
          <h2 className="text-fs-xs tracking-mid-kavan text-t-lo uppercase">{tr('Record')}</h2>

          <div className="grid gap-4 md:grid-cols-2">
            <FormInput<MediaFormValues>
              name="slug"
              dir="ltr"
              label={tr('Slug')}
              required
              description={
                editing
                  ? tr('Changing this moves the public URL. The old one stops resolving.')
                  : undefined
              }
              classNames={{ input: 'font-mono' }}
            />
          </div>
        </section>

        <section className="flex flex-col gap-5 border-t border-rule pt-8">
          <div className="flex flex-col gap-1">
            <h2 className="text-fs-xs tracking-mid-kavan text-t-lo uppercase">{tr('Filters')}</h2>
            <p className="text-fs-xs tracking-flat-kavan text-t-xlo">
              {tr(
                'One per filter of the public rail, in its order. They also head the facts table on the public page. The filters and their options are edited in the filter editor above the list.',
              )}
            </p>
          </div>

          <FilterAxisFields<MediaFormValues>
            axes={axes}
            terms={terms}
            current={media?.filters ?? {}}
          />

          {/* After the filters: which project the entry is about (D4 keeps it on the form). */}
          <div className="grid gap-4 md:grid-cols-2">
            <FormSelect<MediaFormValues>
              name="projectSlug"
              label={tr('Related project')}
              options={relatedProjectOptions}
              description={tr(
                'Not every entry is about a project — awards and lectures often have none.',
              )}
            />
          </div>
        </section>

        <section className="flex flex-col gap-6 border-t border-rule pt-8">
          <div className="flex flex-col gap-1">
            <h2 className="text-fs-xs tracking-mid-kavan text-t-lo uppercase">{tr('Content')}</h2>
            <p className="text-fs-xs tracking-flat-kavan text-t-xlo">
              {tr(
                'English on the left, Persian on the right. A field marked with an asterisk is required in BOTH languages: since prompt 14 an empty Persian field is a refusal, not a silent copy of the English one.',
              )}
            </p>
          </div>

          {MEDIA_LOCALE_FIELDS.map(field => (
            <LocaleFieldPair<MediaFormValues>
              key={field.en}
              label={tr(field.label)}
              en={field.en}
              fa={field.fa}
              multiline={field.multiline}
              rows={'rows' in field ? field.rows : undefined}
              required={'required' in field ? field.required : false}
            />
          ))}
        </section>

        <section className="flex flex-col gap-6 border-t border-rule pt-8">
          <div className="flex flex-col gap-1">
            <h2 className="text-fs-xs tracking-mid-kavan text-t-lo uppercase">{tr('Facts')}</h2>
            <p className="text-fs-xs tracking-flat-kavan text-t-xlo">
              {tr(
                'Rows for the facts table on the public page, after the filters and in this order — “Location: Tehran”, “Lead Architect: Mansoureh Moslehi”. Pick a label and give the value in English, in Persian or in both; a row with one language shows on that language’s page only. The labels themselves are managed under Fact labels.',
              )}
            </p>
          </div>

          <CreditRowsField<MediaFormValues>
            name="credits"
            labels={factLabels}
            label={tr('Fact rows')}
          />
        </section>

        <section className="flex flex-col gap-6 border-t border-rule pt-8">
          <div className="flex flex-col gap-1">
            <h2 className="text-fs-xs tracking-mid-kavan text-t-lo uppercase">{tr('Videos')}</h2>
            <p className="text-fs-xs tracking-flat-kavan text-t-xlo">
              {tr(
                "Optional. Shown in a Videos section on the entry's page, in this order. The file is stored on this server and played by the visitor's browser.",
              )}
            </p>
          </div>

          <VideoListField<MediaFormValues>
            name="videos"
            label={tr('Videos')}
            description={tr(
              'Drag a row by its handle to reorder — or focus the handle and use the arrow keys. The order is saved with the record.',
            )}
          />
        </section>

        <section className="flex flex-col gap-6 border-t border-rule pt-8">
          <div className="flex flex-col gap-1">
            <h2 className="text-fs-xs tracking-mid-kavan text-t-lo uppercase">
              {tr('Photographs')}
            </h2>
            <p className="text-fs-xs tracking-flat-kavan text-t-xlo">
              {tr(
                'Optional, and empty is a normal state — an entry with no photographs simply shows none. A cover and a gallery, the same as a project: an exhibition or a lecture is photographed like anything else. A description is required in both languages for every image you add.',
              )}
            </p>
          </div>

          <ImageUploadField<MediaFormValues>
            name="coverImage"
            label={tr('Cover image')}
            itemLabel={tr('cover')}
            description={tr("Shown on the card and as the first plate on this entry's page.")}
          />

          <LocaleFieldPair<MediaFormValues>
            label={tr('Cover description')}
            en="coverAltEn"
            fa="coverAltFa"
            requiredWithImage="coverImage"
            description={tr('What the image shows. Required once there is a cover.')}
          />

          <GalleryField<MediaFormValues>
            name="gallery"
            label={tr('Gallery')}
            description={tr(
              'Shown after the cover on the public page, in this order. Drag a row by its handle to reorder — or focus the handle and use the arrow keys. The order is saved with the record.',
            )}
          />
        </section>

        <section className="flex flex-col gap-6 border-t border-rule pt-8">
          <div className="flex flex-col gap-1">
            <h2 className="text-fs-xs tracking-mid-kavan text-t-lo uppercase">
              {tr('Page layout')}
            </h2>
            <p className="text-fs-xs tracking-flat-kavan text-t-xlo">
              {tr(
                'How the public page is laid out. The title and what sits under it always come first.',
              )}
            </p>
          </div>

          <ShowCoverField />

          <DetailLayoutField<MediaSectionKey>
            sectionLabels={{
              note: tr('Note'),
              videos: tr('Videos'),
              photos: tr('Photos'),
              facts: tr('Facts'),
              related: tr('Related project'),
              gallery: tr('Gallery'),
            }}
          />
        </section>
      </RecordForm>
    </div>
  );
}
