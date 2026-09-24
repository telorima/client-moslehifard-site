// src/modules/dashboard/components/DesignWorkForm.tsx
/**
 * The design-work editor. One form, both languages, create and edit — same shape as
 * `ProjectForm`, see that component for the reasoning behind the single-component,
 * `project`-present-means-edit design.
 *
 * ─── TEAM AND FACTS ARE NOT `LocaleFieldPair`S ────────────────────────────────────
 * They are array-valued, so each gets its own English/Persian pair of
 * `RepeatableListField` / `RepeatableGroupField` instances laid out the same way
 * `LocaleFieldPair` lays out a scalar pair — English on the left, Persian on the right with
 * `dir="rtl"` and `lang="fa"` on the Persian side only.
 */
'use client';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { zodResolver } from '@hookform/resolvers/zod';
import { FormInput, FormSelect } from '@/common/components/form';
import type { TaxonomyTermRow } from '@/common/schemas/taxonomy';
import type { FactLabelRow } from '@/common/schemas/fact-label';
import { withCurrentValues } from '@/common/utils/taxonomy';
import { axisOptions, toControlOptions } from '../lib/taxonomy-options';
import type { DesignWorkRow } from '@/common/schemas/design-work';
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
import { RecordForm, RecordFormCancel } from './RecordForm';
import { LocaleFieldPair } from './LocaleFieldPair';
import { ImageUploadField } from './ImageUploadField';
import { GalleryField } from './GalleryField';
import { CreditRowsField } from './CreditRowsField';
import { RepeatableListField } from './RepeatableListField';
import { RepeatableGroupField } from './RepeatableGroupField';
import { DeleteRecordDialog } from './DeleteRecordDialog';
import { useDashboardIntl } from '../i18n/DashboardIntlProvider';

const LIST_PATH = '/dashboard/design';

const FACT_COLUMNS = [
  { key: 'k', label: 'Key' },
  { key: 'v', label: 'Value' },
] as const;

export interface DesignWorkFormProps {
  /** Absent on the create screen. */
  designWork?: DesignWorkRow;
  /**
   * Every design term, read from `taxonomy_terms` by the ROUTE and passed in — a client form
   * cannot import a `server-only` service. See `ProjectForm` for the full note.
   */
  terms: readonly TaxonomyTermRow[];
  /**
   * Every fact label, hidden ones included, read by the ROUTE (prompt 21) — a client form
   * cannot import a `server-only` service. The facts section's selects offer them.
   */
  factLabels: readonly FactLabelRow[];
}

export function DesignWorkForm({ designWork, terms, factLabels }: DesignWorkFormProps) {
  const router = useRouter();
  const intl = useDashboardIntl();
  const { tr, isRTL } = intl;
  const editing = designWork !== undefined;
  // The record's own title in the interface language, falling back to the other one.
  const recordTitle = editing
    ? (isRTL ? designWork.titleFa || designWork.titleEn : designWork.titleEn) || designWork.slug
    : '';

  // The record's own values are merged in, so a retired or undeclared value is displayed and
  // saved back unchanged rather than silently rewritten — see `ProjectForm`.
  const categoryOptions = withCurrentValues(
    axisOptions(terms, 'category', intl),
    designWork ? [designWork.category] : [],
  );
  const statusOptions = withCurrentValues(
    axisOptions(terms, 'status', intl),
    designWork ? [designWork.status] : [],
  );

  const defaultValues: DesignWorkFormValues = designWork
    ? toDesignWorkFormValues(designWork)
    : {
        ...EMPTY_DESIGN_WORK_FORM,
        category: categoryOptions[0]?.value ?? '',
        status: statusOptions[0]?.value ?? '',
      };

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
        resolver={zodResolver(designWorkFormSchema)}
        defaultValues={defaultValues}
        fields={DESIGN_WORK_FORM_FIELDS}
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
            <FormInput<DesignWorkFormValues>
              name="year"
              dir="ltr"
              label={tr('Year')}
              type="number"
              inputMode="numeric"
              required
            />
            <FormSelect<DesignWorkFormValues>
              name="category"
              label={tr('Category')}
              options={toControlOptions(categoryOptions, intl)}
              required
            />
            <FormSelect<DesignWorkFormValues>
              name="status"
              label={tr('Status')}
              options={toControlOptions(statusOptions, intl)}
              required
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
                'Extra rows for the facts table on the public page, under its fixed rows and in this order — “Lead Architect: Mansoureh Moslehi”. Pick a label and give the value in both languages. The labels themselves are managed under Fact labels.',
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
          <h2 className="text-fs-xs tracking-mid-kavan text-t-lo uppercase">{tr('Team')}</h2>
          <div className="grid gap-4 md:grid-cols-2">
            <RepeatableListField<DesignWorkFormValues>
              name="teamEn"
              label={tr('Team · English')}
              itemLabel={tr('Team member')}
            />
            <RepeatableListField<DesignWorkFormValues>
              name="teamFa"
              label={tr('Team · Persian')}
              itemLabel={tr('Team member')}
              dir="rtl"
              lang="fa"
            />
          </div>
        </section>

        <section className="flex flex-col gap-6 border-t border-rule pt-8">
          {/*
            THE FREE-TEXT FACTS, renamed "Other facts" in prompt 21 so the two sections do not
            read alike. They stay beside the new rows (AGENTS.md, prompt 21, decision iii):
            a key and a value typed per language, rendered after the fact rows.
          */}
          <div className="flex flex-col gap-1">
            <h2 className="text-fs-xs tracking-mid-kavan text-t-lo uppercase">
              {tr('Other facts')}
            </h2>
            <p className="text-fs-xs tracking-flat-kavan text-t-xlo">
              {tr(
                'Free-text rows typed separately in each language, shown after the fact rows above. Prefer the fact rows: their labels are shared and translated once.',
              )}
            </p>
          </div>
          <div className="grid gap-4 md:grid-cols-2">
            <RepeatableGroupField<DesignWorkFormValues>
              name="factsEn"
              label={tr('Other facts · English')}
              columns={FACT_COLUMNS}
              emptyRow={{ k: '', v: '' }}
              itemLabel={tr('Fact')}
            />
            <RepeatableGroupField<DesignWorkFormValues>
              name="factsFa"
              label={tr('Other facts · Persian')}
              columns={FACT_COLUMNS}
              emptyRow={{ k: '', v: '' }}
              itemLabel={tr('Fact')}
              dir="rtl"
              lang="fa"
            />
          </div>
        </section>
      </RecordForm>
    </div>
  );
}
