// src/modules/dashboard/components/DesignWorkForm.tsx
/**
 * The design-work editor. One form, both languages, create and edit — same shape as
 * `ProjectForm`, see that component for the reasoning behind the single-component,
 * `project`-present-means-edit design.
 *
 * ─── TOP TO BOTTOM (prompt 24) ────────────────────────────────────────────────────
 * Slug; Filters (`FilterAxisFields` — category, status, year as seeded); Title, Blurb,
 * Description; Facts; PDF (prompt 27, `PdfUploadField`); Photographs; Page layout (prompt 28,
 * `DetailLayoutField`). ~~Client, scope, materials, the Team lists and the
 * free-text "Other facts"~~ are gone from the form: the first four are fact rows since
 * migration 0008, and the free-text facts are retired with their columns.
 */
'use client';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { zodResolver } from '@hookform/resolvers/zod';
import type { Path } from 'react-hook-form';
import { FormInput } from '@/common/components/form';
import type { TaxonomyTermRow } from '@/common/schemas/taxonomy';
import type { FactLabelRow } from '@/common/schemas/fact-label';
import type { FilterAxisRow } from '@/common/schemas/filter-axis';
import type { DesignWorkRow } from '@/common/schemas/design-work';
import type { DesignSectionKey } from '@/common/schemas/detail-layout';
import {
  createDesignWorkAction,
  deleteDesignWorkAction,
  updateDesignWorkAction,
} from '../actions/design-work-actions';
import {
  DESIGN_WORK_FORM_FIELDS,
  DESIGN_WORK_LOCALE_FIELDS,
  EMPTY_DESIGN_WORK_FORM,
  designWorkFormSchema,
  toDesignWorkFormValues,
  type DesignWorkFormValues,
} from '../schemas/design-work-form';
import { filterFieldName, newFilterFormValues, requireFilters } from '../schemas/filters-form';
import { RecordForm, RecordFormCancel } from './RecordForm';
import { LocaleFieldPair } from './LocaleFieldPair';
import { ImageUploadField } from './ImageUploadField';
import { GalleryField } from './GalleryField';
import { PdfUploadField } from './PdfUploadField';
import { DetailLayoutField } from './DetailLayoutField';
import { ShowCoverField } from './ShowCoverField';
import { CreditRowsField } from './CreditRowsField';
import { FilterAxisFields } from './FilterAxisFields';
import { DeleteRecordDialog } from './DeleteRecordDialog';
import { useDashboardIntl } from '../i18n/DashboardIntlProvider';

const LIST_PATH = '/dashboard/design';

export interface DesignWorkFormProps {
  /** Absent on the create screen. */
  designWork?: DesignWorkRow;
  /**
   * Every design term, read from `taxonomy_terms` by the ROUTE and passed in — a client form
   * cannot import a `server-only` service. See `ProjectForm` for the full note.
   */
  terms: readonly TaxonomyTermRow[];
  /** Every design AXIS, hidden ones included, read by the ROUTE (prompt 24). See `ProjectForm`. */
  axes: readonly FilterAxisRow[];
  /**
   * Every fact label, hidden ones included, read by the ROUTE (prompt 21) — a client form
   * cannot import a `server-only` service. The facts section's selects offer them.
   */
  factLabels: readonly FactLabelRow[];
}

export function DesignWorkForm({ designWork, terms, axes, factLabels }: DesignWorkFormProps) {
  const router = useRouter();
  const intl = useDashboardIntl();
  const { tr, isRTL } = intl;
  const editing = designWork !== undefined;
  // The record's own title in the interface language, falling back to the other one.
  const recordTitle = editing
    ? (isRTL ? designWork.titleFa || designWork.titleEn : designWork.titleEn) || designWork.slug
    : '';

  // Filter values carried through, a new record's required axes pre-filled — see `ProjectForm`.
  const defaultValues: DesignWorkFormValues = designWork
    ? toDesignWorkFormValues(designWork, axes)
    : {
        ...EMPTY_DESIGN_WORK_FORM,
        filters: newFilterFormValues(
          axes,
          key => terms.find(term => term.axis === key && term.visible)?.value,
        ),
      };
  const fields: Path<DesignWorkFormValues>[] = [
    ...DESIGN_WORK_FORM_FIELDS,
    ...axes.map(axis => filterFieldName(axis)),
  ];

  return (
    <div className="flex max-w-[64rem] flex-col gap-8">
      <header className="flex flex-col gap-1">
        <h1 className="text-fs-xl tracking-tight-kavan text-t-hi uppercase">
          {editing ? recordTitle : tr('New design work')}
        </h1>
        <p className="text-fs-xs tracking-mid-kavan text-t-lo uppercase">
          {editing ? `design-works · id ${designWork.id}` : `design-works · ${tr('new record')}`}
        </p>
      </header>

      <RecordForm<DesignWorkFormValues, { slug: string }>
        resolver={zodResolver(
          designWorkFormSchema.superRefine(
            requireFilters(axes, axis => (isRTL && axis.labelFa.trim()) || axis.labelEn),
          ),
        )}
        defaultValues={defaultValues}
        fields={fields}
        submitLabel={editing ? tr('Save changes') : tr('Create design work')}
        successMessage={
          editing ? tr('Saved. The public site is already showing it.') : tr('Design work created.')
        }
        allowPristine={!editing}
        resetToSubmitted={editing}
        onSave={values =>
          editing ? updateDesignWorkAction(designWork.id, values) : createDesignWorkAction(values)
        }
        onSaved={data => {
          if (!editing) {
            router.replace(`${LIST_PATH}/${data.slug}`);
            router.refresh();
            return;
          }
          if (data.slug !== designWork.slug) router.replace(`${LIST_PATH}/${data.slug}`);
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
                recordKind={tr('design work')}
                onConfirm={() => deleteDesignWorkAction(designWork.id)}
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
            <FormInput<DesignWorkFormValues>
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

          <FilterAxisFields<DesignWorkFormValues>
            axes={axes}
            terms={terms}
            current={designWork?.filters ?? {}}
          />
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

          {DESIGN_WORK_LOCALE_FIELDS.map(field => (
            <LocaleFieldPair<DesignWorkFormValues>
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

          <CreditRowsField<DesignWorkFormValues>
            name="credits"
            labels={factLabels}
            label={tr('Fact rows')}
          />
        </section>

        <section className="flex flex-col gap-6 border-t border-rule pt-8">
          <div className="flex flex-col gap-1">
            <h2 className="text-fs-xs tracking-mid-kavan text-t-lo uppercase">{tr('PDF')}</h2>
            <p className="text-fs-xs tracking-flat-kavan text-t-xlo">
              {tr(
                'Optional. One PDF for the work — a presentation, a set of drawings — shown on its page after the description, the same file in both languages. It is stored on this server.',
              )}
            </p>
          </div>

          <PdfUploadField<DesignWorkFormValues> name="pdfFile" label={tr('PDF file')} />
        </section>

        <section className="flex flex-col gap-6 border-t border-rule pt-8">
          <div className="flex flex-col gap-1">
            <h2 className="text-fs-xs tracking-mid-kavan text-t-lo uppercase">
              {tr('Photographs')}
            </h2>
            <p className="text-fs-xs tracking-flat-kavan text-t-xlo">
              {tr(
                'Optional, and empty is a normal state — a work with no photographs simply shows none. Every image you do add needs a description in both languages — the Persian one is not filled in from the English, because it is heard rather than read.',
              )}
            </p>
          </div>

          <ImageUploadField<DesignWorkFormValues>
            name="coverImage"
            label={tr('Cover image')}
            itemLabel={tr('cover')}
            description={tr("Shown on the card and as the first plate on the work's page.")}
          />

          <LocaleFieldPair<DesignWorkFormValues>
            label={tr('Cover description')}
            en="coverAltEn"
            fa="coverAltFa"
            requiredWithImage="coverImage"
            description={tr('What the photograph shows. Required once there is a cover.')}
          />

          <GalleryField<DesignWorkFormValues>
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

          <DetailLayoutField<DesignSectionKey>
            sectionLabels={{
              description: tr('Description'),
              pdf: tr('PDF'),
              photos: tr('Photos'),
              facts: tr('Facts'),
              gallery: tr('Gallery'),
            }}
          />
        </section>
      </RecordForm>
    </div>
  );
}
