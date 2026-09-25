// src/modules/dashboard/components/FactLabelListScreen.tsx
/**
 * `/dashboard/fact-labels` (prompt 21) — the unlimited, editable list of FACT LABELS: "Lead
 * Architect", "Photographer", "Structure", "Design Team", each in English and Persian.
 *
 * A record's facts table on its detail page prints its fixed rows (Type, Status, Scale, …)
 * and then its own fact rows, each a label from THIS list plus a value the record's form
 * holds. So the list is edited once, here, and every record picks from it.
 *
 * The screen is the taxonomy editor's pattern (`TaxonomyEditor`) on a page of its own
 * rather than folded into a subject's page, because a label is shared by all three
 * subjects: a create form at the top, then one row per label with both texts, the number
 * of records using it, a visible checkbox, an inline edit, a delete that is refused while
 * records use it, and a drag handle — the order this list and the record forms' selects
 * show.
 */
'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { zodResolver } from '@hookform/resolvers/zod';
import { Button, Checkbox } from '@/common/components/ds';
import { FormInput } from '@/common/components/form';
import type { FactLabelRow } from '@/common/schemas/fact-label';
import type { FactLabelUsage } from '@/common/services/fact-label-service';
import {
  createFactLabelAction,
  deleteFactLabelAction,
  moveFactLabelAction,
  setFactLabelVisibilityAction,
  updateFactLabelAction,
} from '../actions/fact-label-actions';
import {
  EMPTY_FACT_LABEL,
  FACT_LABEL_FIELDS,
  factLabelFormSchema,
  toFactLabelFormValues,
  type FactLabelFormValues,
} from '../schemas/fact-label-form';
import { RecordForm } from './RecordForm';
import { DeleteRecordDialog } from './DeleteRecordDialog';
import { SortableDragHandle, SortableList } from './SortableList';
import { useDashboardIntl } from '../i18n/DashboardIntlProvider';

export interface FactLabelListScreenProps {
  /** Every label, hidden ones included, in `sortOrder`. From `listFactLabelRows`. */
  labels: readonly FactLabelRow[];
  /** `usage[id]` — how many records name the label. From `getFactLabelUsage`. */
  usage: FactLabelUsage;
}

export function FactLabelListScreen({ labels, usage }: FactLabelListScreenProps) {
  const { tr } = useDashboardIntl();

  return (
    <div className="flex max-w-[64rem] flex-col gap-8">
      <header className="flex flex-col gap-1">
        <h1 className="text-fs-xl tracking-tight-kavan text-t-hi uppercase">{tr('Fact labels')}</h1>
        <p className="text-fs-xs tracking-mid-kavan text-t-lo uppercase">
          fact_labels ·{' '}
          {tr(labels.length === 1 ? '{count} label' : '{count} labels', {
            count: labels.length,
          })}
        </p>
        <p className="text-fs-xs tracking-flat-kavan text-t-xlo">
          {tr(
            'The labels of the extra rows in a detail page’s facts table — Lead Architect, Photographer, Structure. A project, design work or media entry picks a label here and gives it a value in its own form, under Facts. Renaming a label changes every page that uses it.',
          )}
        </p>
      </header>

      <CreateLabel />

      <ul className="flex flex-col">
        <SortableList<number>
          id="fact-label-order"
          variant="item"
          itemNoun={tr('label')}
          commit={{ to: 'server', action: moveFactLabelAction }}
          items={labels.map(label => ({
            id: label.id,
            name: label.labelEn,
            className: 'flex flex-col gap-3 border-t border-rule py-3',
            children: <LabelRow label={label} count={usage[label.id] ?? 0} />,
          }))}
        />
        {labels.length === 0 && (
          <li className="border-t border-rule py-3 text-fs-xs text-t-xlo">
            {tr('No fact labels yet. Add the first one above.')}
          </li>
        )}
      </ul>
    </div>
  );
}

/* ── One label ────────────────────────────────────────────────────────────────── */

/** A label's contents. No `<li>` of its own: `SortableList` owns the element and its drag ref. */
function LabelRow({ label, count }: { label: FactLabelRow; count: number }) {
  const router = useRouter();
  const { tr } = useDashboardIntl();
  const [editing, setEditing] = useState(false);
  const [visibilityError, setVisibilityError] = useState<string | null>(null);

  const toggleVisible = async (next: boolean) => {
    setVisibilityError(null);
    const result = await setFactLabelVisibilityAction({ id: label.id, visible: next });
    if (result.ok) {
      router.refresh();
      return;
    }
    setVisibilityError(
      result.status === 401
        ? tr('Your session has expired. Reload the page and sign in again.')
        : tr('That did not save. Try again.'),
    );
  };

  return (
    <>
      <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
        <span className="min-w-[10rem] flex-1 text-fs-sm tracking-flat-kavan text-t-hi">
          {label.labelEn}
        </span>
        {/* Its own direction and language, as `TaxonomyEditor` prints a Persian label. */}
        <span dir="rtl" lang="fa" className="min-w-[10rem] flex-1 text-fs-sm text-t-md">
          {label.labelFa}
        </span>
        <span className="w-24 text-fs-xs text-t-xlo tabular-nums">
          {tr(count === 1 ? '{count} record' : '{count} records', { count })}
        </span>

        <div className="flex items-center gap-3">
          <Checkbox
            checked={label.visible}
            onCheckedChange={next => void toggleVisible(next === true)}
            label={<span className="text-fs-xs text-t-lo">{tr('On the site')}</span>}
            aria-label={tr('Show {label} on the site', { label: label.labelEn })}
          />
          <Button variant="ghost" size="sm" onClick={() => setEditing(value => !value)}>
            {editing ? tr('Close') : tr('Edit')}
          </Button>
          <DeleteRecordDialog
            recordName={label.labelEn}
            recordKind={tr('fact label')}
            onConfirm={() => deleteFactLabelAction(label.id)}
            onDeleted={() => router.refresh()}
            /**
             * THE IN-USE REFUSAL: 409 with `{ count }`. The rows naming this label would
             * silently drop off their pages, so the delete is refused and the sentence points
             * at the checkbox — which takes the rows off the site and keeps every record's
             * value. Branches on the status and the named key, never on the message.
             */
            resolveRefusal={failure => {
              if (failure.status !== 409) return null;
              const body = failure.body as { count?: number } | undefined;
              const using = body?.count ?? count;
              return tr(
                using === 1
                  ? 'Used by {count} record, so it cannot be deleted. Hide it instead: clear “On the site” and its rows leave every page while the record keeps its value.'
                  : 'Used by {count} records, so it cannot be deleted. Hide it instead: clear “On the site” and its rows leave every page while the records keep their values.',
                { count: using },
              );
            }}
            trigger={
              <Button variant="ghost" size="sm">
                {tr('Delete')}
              </Button>
            }
          />
          <SortableDragHandle />
        </div>
      </div>

      {visibilityError && (
        <p role="alert" className="text-fs-xs text-danger">
          {visibilityError}
        </p>
      )}

      {editing && (
        <div className="border-s-2 border-rule ps-4">
          <RecordForm<FactLabelFormValues, void>
            resolver={zodResolver(factLabelFormSchema)}
            defaultValues={toFactLabelFormValues(label)}
            fields={FACT_LABEL_FIELDS}
            submitLabel={tr('Save labels')}
            successMessage={tr('Saved. Every page using it already shows the new text.')}
            resetToSubmitted
            onSave={values => updateFactLabelAction({ id: label.id, ...values })}
            onSaved={() => {
              setEditing(false);
              router.refresh();
            }}
          >
            <LabelPair />
          </RecordForm>
        </div>
      )}
    </>
  );
}

/* ── Adding a label ───────────────────────────────────────────────────────────── */

function CreateLabel() {
  const router = useRouter();
  const { tr } = useDashboardIntl();

  return (
    <section className="flex flex-col gap-3 border border-rule p-4">
      <h2 className="text-fs-xs tracking-mid-kavan text-t-lo uppercase">
        {tr('Add a fact label')}
      </h2>
      <RecordForm<FactLabelFormValues, { id: number }>
        resolver={zodResolver(factLabelFormSchema)}
        defaultValues={EMPTY_FACT_LABEL}
        fields={FACT_LABEL_FIELDS}
        submitLabel={tr('Add label')}
        successMessage={tr('Added. It is selectable on the record forms straight away.')}
        allowPristine
        onSave={values => createFactLabelAction(values)}
        onSaved={() => router.refresh()}
      >
        <LabelPair />
      </RecordForm>
    </section>
  );
}

/** The two texts side by side, Persian in its own direction — `TaxonomyEditor`'s pair. */
function LabelPair() {
  const { tr } = useDashboardIntl();
  return (
    <div className="grid gap-4 md:grid-cols-2">
      <FormInput<FactLabelFormValues>
        name="labelEn"
        label={tr('Label · English')}
        required
        placeholder="Lead Architect"
      />
      <FormInput<FactLabelFormValues>
        name="labelFa"
        label={tr('Label · Persian')}
        required
        dir="rtl"
        lang="fa"
        placeholder="معمار ارشد"
        classNames={{ input: 'text-end' }}
      />
    </div>
  );
}
