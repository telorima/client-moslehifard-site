// src/modules/dashboard/components/ProjectForm.tsx
/**
 * The project editor. One form, both languages, create and edit.
 *
 * ─── ONE COMPONENT FOR BOTH MODES ─────────────────────────────────────────────────
 * `project` present = edit, absent = create. The two differ in four small ways — which
 * action is called, what the button says, whether it resets to the submitted values, and
 * whether there is a delete control — and all four are props. Two components would be two
 * places to add a field to, and the field would get added to one of them.
 *
 * ─── THE TRANSLATED FIELDS ARE DRIVEN BY A LIST ───────────────────────────────────
 * `PROJECT_LOCALE_FIELDS` in the schema file names the five pairs; this renders one
 * `LocaleFieldPair` each. So adding a translated column to `projects` means adding one entry
 * to that list, and it is structurally impossible to add the English half of a field and
 * forget the Persian one.
 *
 * ─── WHAT HAPPENS AFTER A SAVE ────────────────────────────────────────────────────
 * A create navigates to the new record's edit page: the editor has just typed sixteen fields
 * and the next thing they want is to see that record, not an empty form. An edit stays put
 * and re-baselines — `resetToSubmitted` — so `isDirty` clears without wiping what was saved.
 *
 * A slug change on an edit also navigates, because the URL it is sitting on no longer
 * resolves. Without that the next reload of the page they are looking at is a 404.
 */
'use client';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { zodResolver } from '@hookform/resolvers/zod';
import { FormInput, FormSelect } from '@/common/components/form';
import type { ProjectRow } from '@/common/schemas/project';
import type { TaxonomyTermRow } from '@/common/schemas/taxonomy';
import type { FactLabelRow } from '@/common/schemas/fact-label';
import { withCurrentValues } from '@/common/utils/taxonomy';
import { axisOptions, toControlOptions } from '../lib/taxonomy-options';
import {
  createProjectAction,
  deleteProjectAction,
  updateProjectAction,
} from '../actions/project-actions';
import {
  EMPTY_PROJECT_FORM,
  PROJECT_FORM_FIELDS,
  PROJECT_LOCALE_FIELDS,
  projectFormSchema,
  toProjectFormValues,
  type ProjectFormValues,
} from '../schemas/project-form';
import { RecordForm, RecordFormCancel } from './RecordForm';
import { LocaleFieldPair } from './LocaleFieldPair';
import { ImageUploadField } from './ImageUploadField';
import { GalleryField } from './GalleryField';
import { CreditRowsField } from './CreditRowsField';
import { FormCheckboxGroup } from './FormCheckboxGroup';
import { DeleteRecordDialog } from './DeleteRecordDialog';
import { useDashboardIntl } from '../i18n/DashboardIntlProvider';

const LIST_PATH = '/dashboard/projects';

export interface ProjectFormProps {
  /** Absent on the create screen. */
  project?: ProjectRow;
  /**
   * Every project term, read from `taxonomy_terms` by the ROUTE and passed in.
   *
   * A prop rather than an import, because this is a `'use client'` component and a client
   * form cannot import a `server-only` service — the same reason `MediaForm` takes its
   * related-project options from the route. It is also what makes a term added a minute ago
   * selectable here with no rebuild: the route reads the table on every request, because
   * nothing under `(dashboard)` is cached.
   */
  terms: readonly TaxonomyTermRow[];
  /**
   * Every fact label, hidden ones included, read by the ROUTE (prompt 21) — a client form
   * cannot import a `server-only` service. The facts section's selects offer them.
   */
  factLabels: readonly FactLabelRow[];
}

export function ProjectForm({ project, terms, factLabels }: ProjectFormProps) {
  const router = useRouter();
  const intl = useDashboardIntl();
  const { tr, isRTL } = intl;
  const editing = project !== undefined;
  // The record's own title in the interface language, falling back to the other one.
  const recordTitle = editing
    ? (isRTL ? project.titleFa || project.titleEn : project.titleEn) || project.slug
    : '';

  /**
   * The record's OWN values are merged into every option list, so a value whose term was
   * retired — or never declared — is still displayed and still saved back unchanged.
   * Without this a select would render blank on it and saving the form would quietly rewrite
   * a field the editor never touched.
   */
  const typeOptions = withCurrentValues(axisOptions(terms, 'type', intl), project?.types ?? []);
  const statusOptions = withCurrentValues(
    axisOptions(terms, 'status', intl),
    project ? [project.status] : [],
  );
  const scaleOptions = withCurrentValues(
    axisOptions(terms, 'scale', intl),
    project ? [project.scale] : [],
  );

  const defaultValues: ProjectFormValues = project
    ? toProjectFormValues(project)
    : {
        ...EMPTY_PROJECT_FORM,
        // The create form opens on the first term of each axis rather than on a blank
        // select. There is no hardcoded first value any more, so "first" means the position
        // the studio put it in.
        status: statusOptions[0]?.value ?? '',
        scale: scaleOptions[0]?.value ?? '',
      };

  return (
    <div className="flex max-w-[64rem] flex-col gap-8">
      <header className="flex flex-col gap-1">
        <h1 className="text-fs-xl tracking-tight-kavan text-t-hi uppercase">
          {editing ? recordTitle : tr('New project')}
        </h1>
        <p className="text-fs-xs tracking-mid-kavan text-t-lo uppercase">
          {editing ? `projects · id ${project.id}` : `projects · ${tr('new record')}`}
        </p>
      </header>

      <RecordForm<ProjectFormValues, { slug: string }>
        // Built HERE, where the schema's concrete type is known — `RecordForm` is generic
        // and cannot construct it. See that component's `resolver` prop.
        resolver={zodResolver(projectFormSchema)}
        defaultValues={defaultValues}
        fields={PROJECT_FORM_FIELDS}
        submitLabel={editing ? tr('Save changes') : tr('Create project')}
        successMessage={
          editing ? tr('Saved. The public site is already showing it.') : tr('Project created.')
        }
        // A create form seeded with valid defaults is never `isDirty` until something is
        // typed, so without this the button on an otherwise-valid form would never enable.
        allowPristine={!editing}
        resetToSubmitted={editing}
        onSave={values =>
          editing ? updateProjectAction(project.id, values) : createProjectAction(values)
        }
        onSaved={data => {
          if (!editing) {
            router.replace(`${LIST_PATH}/${data.slug}`);
            router.refresh();
            return;
          }
          // A rename moves the record's URL. Staying put would leave the editor on a path
          // that 404s the moment they reload it.
          if (data.slug !== project.slug) router.replace(`${LIST_PATH}/${data.slug}`);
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
                recordKind={tr('project')}
                onConfirm={() => deleteProjectAction(project.id)}
                onDeleted={() => {
                  // The record this page renders is gone, so there is nothing to refresh
                  // into — go back to the list.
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
            <FormInput<ProjectFormValues>
              name="slug"
              dir="ltr"
              label={tr('Slug')}
              required
              description={
                editing
                  ? tr('Changing this moves the public URL. The old one stops resolving.')
                  : tr('Lowercase words separated by single hyphens. It becomes the public URL.')
              }
              classNames={{ input: 'font-mono' }}
            />
            <FormInput<ProjectFormValues>
              name="year"
              dir="ltr"
              label={tr('Year')}
              type="number"
              inputMode="numeric"
              required
            />
            <FormSelect<ProjectFormValues>
              name="status"
              label={tr('Status')}
              options={toControlOptions(statusOptions, intl)}
              required
            />
            <FormSelect<ProjectFormValues>
              name="scale"
              label={tr('Scale')}
              options={toControlOptions(scaleOptions, intl)}
              required
            />
            <FormInput<ProjectFormValues>
              name="area"
              label={tr('Area')}
              description={tr('Free text, as it appears on the public page — “1,450 m²”.')}
            />
          </div>

          <FormCheckboxGroup<ProjectFormValues>
            name="types"
            label={tr('Types')}
            required
            options={toControlOptions(typeOptions, intl)}
            description={tr(
              'A project can carry more than one. These drive the public filter rail, and the list of them is editable in the taxonomy panel above the project list.',
            )}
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

          {PROJECT_LOCALE_FIELDS.map(field => (
            <LocaleFieldPair<ProjectFormValues>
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

          <CreditRowsField<ProjectFormValues>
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
                'Optional, and empty is a normal state — a project with no photographs simply shows none. A description is required in both languages for every image you do add: it is what a reader who cannot see the photograph gets instead, and the Persian one is not filled in from the English, because a Persian screen reader would read out an English sentence.',
              )}
            </p>
          </div>

          <ImageUploadField<ProjectFormValues>
            name="coverImage"
            label={tr('Cover image')}
            itemLabel={tr('cover')}
            description={tr('Shown on the project card and as the first plate on its page.')}
          />

          <LocaleFieldPair<ProjectFormValues>
            label={tr('Cover description')}
            en="coverAltEn"
            fa="coverAltFa"
            // Marked required exactly while there IS a cover, which is what the schema
            // refuses on — see `LocaleFieldPair`'s header.
            requiredWithImage="coverImage"
            description={tr(
              'What the photograph shows — read aloud in place of it. Required once there is a cover.',
            )}
          />

          <GalleryField<ProjectFormValues>
            name="gallery"
            label={tr('Gallery')}
            description={tr(
              'Shown after the cover on the public page, in this order. Drag a row by its handle to reorder — or focus the handle and use the arrow keys. The order is saved with the record.',
            )}
          />
        </section>
      </RecordForm>
    </div>
  );
}
