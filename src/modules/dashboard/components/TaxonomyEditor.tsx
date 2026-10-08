// src/modules/dashboard/components/TaxonomyEditor.tsx
/**
 * THE FILTER EDITOR — the AXES of one subject and the TERMS under each, one component,
 * mounted three times, once per subject.
 *
 * It is what made the taxonomy editable: adding a category, retiring one, changing the order
 * options appear in and changing a Persian label were all code edits and a deploy before
 * prompt 9. SINCE PROMPT 24 THE AXES ARE EDITABLE HERE TOO — they were constants
 * (`SUBJECT_AXES`) and are rows of `filter_axes` now. Per axis this offers: add (a key, both
 * labels, a kind, required), edit the labels and `required`, the visible toggle, a drag
 * handle, and delete — refused with the count while any record carries a value on it. The key
 * and the kind are shown and never editable (D2). Terms nest under each `single` or `multi`
 * axis exactly as before; a `year` axis has none — its options are the years the records
 * carry.
 *
 * ─── ONE COMPONENT, THREE SUBJECTS ────────────────────────────────────────────────
 * `subject` is the only difference between the copy on `/dashboard/projects`, `/dashboard/
 * design` and `/dashboard/media`. Three copies of this would be three places to fix one bug,
 * and `index.ts` already lists which pieces exist to be reused rather than copied.
 *
 * ─── IT LIVES ON EACH SUBJECT'S OWN PAGE, NOT ON A SETTINGS PAGE ──────────────────
 * Above the record list, collapsed. That placement is the feature: the relationship between
 * an axis or a term and the records using it is only visible when they are on one screen, and
 * the question an editor actually has — "can I get rid of this one?" — is answerable here and
 * nowhere else, because the count is right there beside it. Prompt 24 kept that decision for
 * the axes rather than adding a settings page.
 *
 * ─── COLLAPSED BY DEFAULT, AS A `<details>` ───────────────────────────────────────
 * The same pattern the filter rail uses, inverted: this page's job is the LIST, and an editor
 * with every axis expanded would push the list off the fold on arrival. `<details>` needs no
 * state and no JavaScript to do it.
 *
 * ─── EVERY ROW SHOWS ITS USE COUNT ────────────────────────────────────────────────
 * Counted from the content rows' `filters`, not from the terms, so it also answers the
 * question the terms cannot: a value some record carries that no term declares shows up as a
 * row marked "no term", rather than being invisible until somebody wonders why the public
 * rail has an option the editor does not list.
 *
 * ─── TWO DRAG CONTEXTS DEEP ───────────────────────────────────────────────────────
 * The axes are one `SortableList`, and each axis's terms another inside its item. A handle
 * reaches the NEAREST item through context, so the axis's handle moves the axis and a term's
 * handle moves the term, and neither list can drop into the other.
 */
'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { zodResolver } from '@hookform/resolvers/zod';
import { Button, Checkbox } from '@/common/components/ds';
import { FormCheckbox, FormInput, FormSelect } from '@/common/components/form';
import { isTermKind, type FilterAxisRow } from '@/common/schemas/filter-axis';
import type { TaxonomySubject, TaxonomyTermRow } from '@/common/schemas/taxonomy';
import type { TaxonomyUsage } from '@/common/services/taxonomy-service';
import type { FilterAxisUsage } from '@/common/services/filter-axis-service';
import {
  createTaxonomyTermAction,
  deleteTaxonomyTermAction,
  moveTaxonomyTermAction,
  setTaxonomyTermVisibilityAction,
  updateTaxonomyTermAction,
} from '../actions/taxonomy-actions';
import {
  createFilterAxisAction,
  deleteFilterAxisAction,
  moveFilterAxisAction,
  setFilterAxisVisibilityAction,
  updateFilterAxisAction,
} from '../actions/filter-axis-actions';
import {
  EMPTY_TAXONOMY_TERM,
  type TaxonomyLabelValues,
  TAXONOMY_CREATE_FIELDS,
  TAXONOMY_EDIT_FIELDS,
  taxonomyTermCreateFormSchema,
  taxonomyTermEditFormSchema,
  toTaxonomyTermEditValues,
  type TaxonomyTermCreateFormValues,
  type TaxonomyTermEditFormValues,
} from '../schemas/taxonomy-form';
import {
  EMPTY_FILTER_AXIS,
  FILTER_AXIS_CREATE_FIELDS,
  FILTER_AXIS_EDIT_FIELDS,
  FILTER_AXIS_KINDS,
  filterAxisCreateFormSchema,
  filterAxisEditFormSchema,
  toFilterAxisEditValues,
  type FilterAxisCreateFormValues,
  type FilterAxisEditFormValues,
} from '../schemas/filter-axis-form';
import { RecordForm } from './RecordForm';
import { DeleteRecordDialog } from './DeleteRecordDialog';
import { SortableDragHandle, SortableList } from './SortableList';
import { useDashboardIntl } from '../i18n/DashboardIntlProvider';
import type { DashboardIntl } from '../i18n/translate';

export interface TaxonomyEditorProps {
  subject: TaxonomySubject;
  /** Every axis of this subject, hidden ones included, in axis order. */
  axes: readonly FilterAxisRow[];
  /** Every term for this subject, hidden ones included, in `sortOrder` within each axis. */
  terms: readonly TaxonomyTermRow[];
  /** `usage[axisKey][value]` — how many content rows carry it. From `getTaxonomyUsage`. */
  usage: TaxonomyUsage;
  /** `axisUsage[axisKey]` — how many records carry any value on it. From `getFilterAxisUsage`. */
  axisUsage: FilterAxisUsage;
}

/** An axis's label in the interface language, falling back to the English. */
function axisName(axis: Pick<FilterAxisRow, 'labelEn' | 'labelFa'>, { isRTL }: DashboardIntl) {
  return (isRTL && axis.labelFa.trim()) || axis.labelEn;
}

export function TaxonomyEditor({ subject, axes, terms, usage, axisUsage }: TaxonomyEditorProps) {
  const intl = useDashboardIntl();
  const { tr } = intl;
  const total = terms.length;

  return (
    <details className="border border-rule">
      <summary className="flex cursor-pointer items-center justify-between gap-4 px-4 py-3 text-fs-xs tracking-mid-kavan text-t-lo uppercase select-none hover:text-t-hi">
        <span>{tr('Filters')}</span>
        <span className="text-t-xlo normal-case">
          {tr(total === 1 ? '{count} term' : '{count} terms', { count: total })}{' '}
          {tr(axes.length === 1 ? 'across {count} axis' : 'across {count} axes', {
            count: axes.length,
          })}
          {' · '}
          {tr('the filters this subject’s records carry, and the public filter rail offers')}
        </span>
      </summary>

      <div className="flex flex-col gap-6 border-t border-rule px-4 py-6">
        <ul className="flex flex-col">
          {/*
            ONE drag context for the AXES of this subject — the order of the rail's groups, the
            form's controls and the facts table's rows. Each axis's terms are a second context
            inside its item; see the header.
          */}
          <SortableList<number>
            id={`filter-axes-${subject}`}
            variant="item"
            itemNoun={tr('filter')}
            commit={{ to: 'server', action: moveFilterAxisAction }}
            items={axes.map(axis => ({
              id: axis.id,
              name: axisName(axis, intl),
              className: 'flex flex-col gap-4 border-t border-rule py-5',
              children: (
                <AxisGroup
                  subject={subject}
                  axis={axis}
                  count={axisUsage[axis.key] ?? 0}
                  terms={terms.filter(term => term.axis === axis.key)}
                  usage={usage[axis.key] ?? {}}
                />
              ),
            }))}
          />

          {axes.length === 0 && (
            <li className="border-t border-rule py-3 text-fs-xs text-t-xlo">
              {tr('No filters yet. The public filter rail shows none until one is added.')}
            </li>
          )}
        </ul>

        <CreateAxis subject={subject} />
      </div>
    </details>
  );
}

/* ────────────────────────────────────────────────────────────────────────────────
   One axis
   ──────────────────────────────────────────────────────────────────────────────── */

/**
 * One axis's contents: its own row (labels, key, kind, count, toggle, edit, delete, handle),
 * then — for a term axis — its terms. Renders NO `<li>` of its own: the element belongs to
 * `SortableList`, which holds the drag ref on it.
 */
function AxisGroup({
  subject,
  axis,
  count,
  terms,
  usage,
}: {
  subject: TaxonomySubject;
  axis: FilterAxisRow;
  count: number;
  terms: readonly TaxonomyTermRow[];
  usage: Record<string, number>;
}) {
  const intl = useDashboardIntl();
  const { tr } = intl;
  const router = useRouter();
  const [editing, setEditing] = useState(false);
  const [visibilityError, setVisibilityError] = useState<string | null>(null);
  const kind = FILTER_AXIS_KINDS.find(item => item.value === axis.kind);

  const toggleVisible = async (next: boolean) => {
    setVisibilityError(null);
    const result = await setFilterAxisVisibilityAction({ id: axis.id, visible: next });
    if (result.ok) {
      router.refresh();
      return;
    }
    // Branch on status, never on message text.
    setVisibilityError(
      result.status === 401
        ? tr('Your session has expired. Reload the page and sign in again.')
        : tr('That did not save. Try again.'),
    );
  };

  return (
    <>
      <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
        <h3 className="min-w-[10rem] flex-1 text-fs-sm tracking-mid-kavan text-t-hi uppercase">
          {axis.labelEn}
          {axis.required && <span className="ms-2 text-t-xlo normal-case">{tr('required')}</span>}
          {!axis.visible && <span className="ms-2 text-t-xlo normal-case">{tr('(hidden)')}</span>}
        </h3>
        <span dir="rtl" lang="fa" className="min-w-[8rem] flex-1 text-fs-sm text-t-md">
          {axis.labelFa}
        </span>
        {/* The KEY — the URL parameter and the key in every record's `filters`. Immutable. */}
        <code className="min-w-[6rem] font-mono text-fs-xs tracking-flat-kavan text-t-lo">
          ?{axis.key}=
        </code>
        <span className="min-w-[8rem] text-fs-xs text-t-lo">
          {kind ? tr(kind.label) : axis.kind}
        </span>
        <span className="w-24 text-fs-xs text-t-xlo tabular-nums">
          {tr(count === 1 ? '{count} record' : '{count} records', { count })}
        </span>

        <div className="flex items-center gap-3">
          <Checkbox
            checked={axis.visible}
            onCheckedChange={next => void toggleVisible(next === true)}
            label={
              <span className="sr-only">
                {tr('Show {label} on the site', { label: axis.labelEn })}
              </span>
            }
            aria-label={tr('Show {label} on the site', { label: axis.labelEn })}
          />

          <Button variant="ghost" size="sm" onClick={() => setEditing(value => !value)}>
            {editing ? tr('Close') : tr('Edit')}
          </Button>

          <DeleteRecordDialog
            recordName={axis.labelEn}
            recordKind={tr('filter')}
            onConfirm={() => deleteFilterAxisAction(axis.id)}
            onDeleted={() => router.refresh()}
            /**
             * THE IN-USE REFUSAL: 409 with `{ count }` while any record carries a value on the
             * axis. The sentence names the number and points at the toggle, which takes the
             * axis off the site and leaves every record's value where it is. Branching on the
             * STATUS and the named key, never on the message.
             */
            resolveRefusal={failure => {
              if (failure.status !== 409) return null;
              const body = failure.body as { count?: number } | undefined;
              const using = body?.count ?? count;
              return tr(
                using === 1
                  ? '{count} record has a value on “{label}”, so it cannot be deleted without orphaning it. Clear the “show on site” checkbox instead — that takes the filter off the public site and leaves every record as it is.'
                  : '{count} records have a value on “{label}”, so it cannot be deleted without orphaning them. Clear the “show on site” checkbox instead — that takes the filter off the public site and leaves every record as it is.',
                { count: using, label: axis.labelEn },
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
          {/* The labels and `required` only: the key and the kind are immutable (D2). */}
          <RecordForm<FilterAxisEditFormValues, void>
            resolver={zodResolver(filterAxisEditFormSchema)}
            defaultValues={toFilterAxisEditValues(axis)}
            fields={FILTER_AXIS_EDIT_FIELDS}
            submitLabel={tr('Save filter')}
            successMessage={tr('Saved. The public rail is already showing it.')}
            resetToSubmitted
            onSave={values => updateFilterAxisAction({ id: axis.id, ...values })}
            onSaved={() => {
              setEditing(false);
              router.refresh();
            }}
          >
            <LabelPair />
            <FormCheckbox<FilterAxisEditFormValues>
              name="required"
              label={tr('Required on every record')}
              description={tr(
                'A record cannot be saved without a value on a required filter. A hidden filter is never required.',
              )}
            />
          </RecordForm>
        </div>
      )}

      {isTermKind(axis.kind) ? (
        <TermList subject={subject} axis={axis} terms={terms} usage={usage} />
      ) : (
        <p className="border-s-2 border-rule ps-4 text-fs-xs text-t-xlo">
          {tr(
            'A year is not a term: the public rail offers the years the records carry, newest first.',
          )}
        </p>
      )}
    </>
  );
}

/* ────────────────────────────────────────────────────────────────────────────────
   One axis's terms
   ──────────────────────────────────────────────────────────────────────────────── */

function TermList({
  subject,
  axis,
  terms,
  usage,
}: {
  subject: TaxonomySubject;
  axis: FilterAxisRow;
  terms: readonly TaxonomyTermRow[];
  usage: Record<string, number>;
}) {
  /**
   * Values some record carries that no term declares.
   *
   * They are shown, not hidden, and that is the editor's half of the degradation the public
   * rails apply: such a value is already rendering on the site and already filtering, so an
   * editor who cannot see it here has no way to explain the option that appears on the rail
   * and no way to give it a Persian label. Listing it makes "declare this properly" a visible
   * next action instead of a mystery.
   */
  const { tr } = useDashboardIntl();
  const declared = new Set(terms.map(term => term.value));
  const undeclared = Object.entries(usage)
    .filter(([value, count]) => count > 0 && !declared.has(value))
    .sort(([a], [b]) => a.localeCompare(b));

  return (
    <section className="flex flex-col gap-3 border-s-2 border-rule ps-4">
      <p className="text-fs-xs tracking-mid-kavan text-t-lo uppercase">
        {tr(terms.length === 1 ? '{count} term' : '{count} terms', { count: terms.length })}
      </p>

      <ul className="flex flex-col">
        {/*
          ONE drag context per AXIS, not per subject and not per page. An axis is the list an
          editor sees and the only list a position means anything in — the table holds every
          axis of every subject, so a term dragged across an axis boundary would be moved
          against options it never appears beside. `moveTaxonomyTerm` refuses such an anchor
          on the server too; this is the half that makes it unreachable in the interface.
        */}
        <SortableList<number>
          id={`taxonomy-${subject}-${axis.key}`}
          variant="item"
          itemNoun={tr('term')}
          commit={{ to: 'server', action: moveTaxonomyTermAction }}
          items={terms.map(term => ({
            id: term.id,
            name: term.labelEn,
            className: 'flex flex-col gap-3 border-t border-rule py-3',
            children: <TermRow term={term} count={usage[term.value] ?? 0} />,
          }))}
        />

        {terms.length === 0 && (
          <li className="border-t border-rule py-3 text-fs-xs text-t-xlo">
            {tr(
              'No terms on this axis yet. Records cannot be saved with a value until one exists.',
            )}
          </li>
        )}

        {undeclared.map(([value, count]) => (
          <UndeclaredRow key={value} value={value} count={count} />
        ))}
      </ul>

      <CreateTerm subject={subject} axis={axis} />
    </section>
  );
}

/* ────────────────────────────────────────────────────────────────────────────────
   One term
   ──────────────────────────────────────────────────────────────────────────────── */

/**
 * One term's contents. It renders NO `<li>` of its own: the element belongs to `SortableList`,
 * which has to hold the drag ref on it. The class list the row used to carry moved to the
 * item, one line above.
 */
function TermRow({ term, count }: { term: TaxonomyTermRow; count: number }) {
  const router = useRouter();
  const { tr } = useDashboardIntl();
  const [editing, setEditing] = useState(false);
  const [visibilityError, setVisibilityError] = useState<string | null>(null);

  const toggleVisible = async (next: boolean) => {
    setVisibilityError(null);
    const result = await setTaxonomyTermVisibilityAction({ id: term.id, visible: next });
    if (result.ok) {
      router.refresh();
      return;
    }
    // Branch on status, never on message text — the rule every failure path here follows.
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
          {term.labelEn}
        </span>

        {/*
          The Persian label in its OWN direction and language, exactly as `LocaleFieldPair`
          treats a Persian input: this is a `dir="ltr"` document, so the browser has to be
          told this run is not, and told which language it is so a screen reader switches
          voice. Without `lang` a Persian label is read out by an English synthesiser.
        */}
        <span dir="rtl" lang="fa" className="min-w-[10rem] flex-1 text-fs-sm text-t-md">
          {term.labelFa}
        </span>

        {/*
          The WIRE VALUE, monospaced and visibly distinct from the labels, because it is the
          string the content rows actually store and the one that appears in a URL. It is
          immutable — see the schema — so it is shown, never offered as an input.
        */}
        <code className="min-w-[9rem] flex-1 font-mono text-fs-xs tracking-flat-kavan text-t-lo">
          {term.value}
        </code>

        <span className="w-24 text-fs-xs text-t-xlo tabular-nums">
          {tr(count === 1 ? '{count} record' : '{count} records', { count })}
        </span>

        <div className="flex items-center gap-3">
          <Checkbox
            checked={term.visible}
            onCheckedChange={next => void toggleVisible(next === true)}
            // Names the TERM, not just "visible": in a list of eleven, eleven identically
            // named checkboxes are eleven controls nobody navigating by control can tell apart.
            label={
              <span className="sr-only">
                {tr('Show {label} on the site', { label: term.labelEn })}
              </span>
            }
            aria-label={tr('Show {label} on the site', { label: term.labelEn })}
          />

          <Button variant="ghost" size="sm" onClick={() => setEditing(value => !value)}>
            {editing ? tr('Close') : tr('Edit')}
          </Button>

          <DeleteRecordDialog
            recordName={term.labelEn}
            recordKind={tr('term')}
            onConfirm={() => deleteTaxonomyTermAction(term.id)}
            onDeleted={() => router.refresh()}
            /**
             * THE IN-USE REFUSAL. The action answers 409 with `{ count }` rather than
             * deleting a term records still carry — there is no foreign key, so the database
             * would accept the delete and silently orphan them. This turns that into the
             * sentence that names the number and points at the toggle, which is the
             * non-destructive thing the person wanted: the option off the site, the records
             * intact. Branching on the STATUS and the named key, never on the message.
             */
            resolveRefusal={failure => {
              if (failure.status !== 409) return null;
              const body = failure.body as { count?: number } | undefined;
              const using = body?.count ?? count;
              return tr(
                using === 1
                  ? '{count} record uses “{value}”, so it cannot be deleted without orphaning it. Clear the “show on site” checkbox instead — that takes the option off the public filter rail and leaves every record reachable.'
                  : '{count} records use “{value}”, so it cannot be deleted without orphaning them. Clear the “show on site” checkbox instead — that takes the option off the public filter rail and leaves every record reachable.',
                { count: using, value: term.value },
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
          {/*
            ONLY THE LABELS. `value` is not editable and is not on this form, because
            renaming it would have to rewrite every content row holding the old string inside
            the same transaction — a partial rename is data corruption behind a green toast.
            The submission schema omits it too, so a crafted POST carrying one is refused
            rather than ignored.
          */}
          <RecordForm<TaxonomyTermEditFormValues, void>
            resolver={zodResolver(taxonomyTermEditFormSchema)}
            defaultValues={toTaxonomyTermEditValues(term)}
            fields={TAXONOMY_EDIT_FIELDS}
            submitLabel={tr('Save labels')}
            successMessage={tr('Saved. The public rail is already showing it.')}
            resetToSubmitted
            onSave={values => updateTaxonomyTermAction({ id: term.id, ...values })}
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

/**
 * A value the records carry that no term declares.
 *
 * It cannot be edited — there is nothing to edit — so the row states the fact and the fix.
 * Adding a term with the same value adopts it: the rail stops falling through to the message
 * catalog and starts using the label, and nothing about the records changes.
 */
function UndeclaredRow({ value, count }: { value: string; count: number }) {
  const { tr } = useDashboardIntl();
  return (
    <li className="flex flex-wrap items-center gap-x-4 gap-y-1 border-t border-rule py-3">
      <code className="min-w-[9rem] flex-1 font-mono text-fs-xs tracking-flat-kavan text-t-md">
        {value}
      </code>
      <span className="flex-1 text-fs-xs text-t-xlo">
        {tr(
          'No term. Still shown on the site and still filterable, labelled from the message catalog or as itself. Add it below to give it labels and a position.',
        )}
      </span>
      <span className="w-24 text-fs-xs text-t-xlo tabular-nums">
        {tr(count === 1 ? '{count} record' : '{count} records', { count })}
      </span>
    </li>
  );
}

/* ────────────────────────────────────────────────────────────────────────────────
   Adding a term
   ──────────────────────────────────────────────────────────────────────────────── */

function CreateTerm({ subject, axis }: { subject: TaxonomySubject; axis: FilterAxisRow }) {
  const router = useRouter();
  const intl = useDashboardIntl();
  const { tr } = intl;
  const [open, setOpen] = useState(false);

  if (!open) {
    return (
      <div>
        <Button variant="ghost" size="sm" onClick={() => setOpen(true)}>
          {tr('Add a {axis} term', { axis: axisName(axis, intl).toLowerCase() })}
        </Button>
      </div>
    );
  }

  return (
    <div className="border border-rule p-4">
      <RecordForm<TaxonomyTermCreateFormValues, { id: number }>
        resolver={zodResolver(taxonomyTermCreateFormSchema)}
        defaultValues={EMPTY_TAXONOMY_TERM}
        fields={TAXONOMY_CREATE_FIELDS}
        submitLabel={tr('Add term')}
        successMessage={tr('Added. It is selectable on the record form straight away.')}
        // A create form seeded with valid defaults is never `isDirty` until something is
        // typed, so without this the button on an otherwise-valid form would never enable.
        allowPristine
        onSave={values => createTaxonomyTermAction({ subject, axis: axis.key, ...values })}
        onSaved={() => {
          setOpen(false);
          router.refresh();
        }}
        actions={
          <Button variant="ghost" size="sm" onClick={() => setOpen(false)}>
            {tr('Cancel')}
          </Button>
        }
      >
        <FormInput<TaxonomyTermCreateFormValues>
          name="value"
          dir="ltr"
          label={tr('Value')}
          required
          description={tr(
            'What the records store, and what appears in a filter URL. Capitalized English, spaces allowed — “Interior Design”. It cannot be changed afterwards; the labels can.',
          )}
          classNames={{ input: 'font-mono' }}
        />
        <LabelPair />
      </RecordForm>
    </div>
  );
}

/* ────────────────────────────────────────────────────────────────────────────────
   Adding an axis (prompt 24)
   ──────────────────────────────────────────────────────────────────────────────── */

/**
 * A new axis: its key, both labels, its kind and whether it is required. It lands LAST and
 * visible; `required` starts unticked, so every existing record stays saveable. The key and
 * the kind cannot be changed afterwards — the form says so.
 */
function CreateAxis({ subject }: { subject: TaxonomySubject }) {
  const router = useRouter();
  const { tr } = useDashboardIntl();
  const [open, setOpen] = useState(false);

  if (!open) {
    return (
      <div>
        <Button variant="outline" size="sm" onClick={() => setOpen(true)}>
          {tr('Add a filter')}
        </Button>
      </div>
    );
  }

  return (
    <div className="border border-rule p-4">
      <RecordForm<FilterAxisCreateFormValues, { id: number }>
        resolver={zodResolver(filterAxisCreateFormSchema)}
        defaultValues={EMPTY_FILTER_AXIS}
        fields={FILTER_AXIS_CREATE_FIELDS}
        submitLabel={tr('Add filter')}
        successMessage={tr('Added. It is on the record form straight away.')}
        allowPristine
        onSave={values => createFilterAxisAction({ subject, ...values })}
        onSaved={() => {
          setOpen(false);
          router.refresh();
        }}
        actions={
          <Button variant="ghost" size="sm" onClick={() => setOpen(false)}>
            {tr('Cancel')}
          </Button>
        }
      >
        <div className="grid gap-4 md:grid-cols-2">
          <FormInput<FilterAxisCreateFormValues>
            name="key"
            dir="ltr"
            label={tr('URL key')}
            required
            description={tr(
              'The URL parameter — ?region=… — and the name the records store values under. Lowercase letters, digits and hyphens. It cannot be changed afterwards; the labels can.',
            )}
            classNames={{ input: 'font-mono' }}
          />
          <FormSelect<FilterAxisCreateFormValues>
            name="kind"
            label={tr('Kind')}
            required
            options={FILTER_AXIS_KINDS.map(item => ({ value: item.value, label: tr(item.label) }))}
            description={tr(
              'How many values a record takes on it. It cannot be changed afterwards.',
            )}
          />
        </div>
        <LabelPair />
        <FormCheckbox<FilterAxisCreateFormValues>
          name="required"
          label={tr('Required on every record')}
          description={tr(
            'Leave it off unless every record already has a value: a required filter refuses to save a record without one.',
          )}
        />
      </RecordForm>
    </div>
  );
}

/**
 * The two labels, side by side, Persian in its own direction.
 *
 * ─── THE REASON THIS IS NOT `LocaleFieldPair` HAS EXPIRED (prompt 14) ────────────
 * It was written out because that component "never marks the Persian side required, and
 * here it IS required" — a real difference when Persian was optional everywhere else and
 * an empty column was filled from the English one on save. Prompt 14 removed that fallback
 * and `LocaleFieldPair` now marks both sides, so this pair is no longer special: what was
 * an exception here is the rule everywhere.
 *
 * It is left as it is rather than folded in, because the two are not interchangeable in
 * MARKUP — `LocaleFieldPair` wraps its pair in a `<fieldset>` with a `<legend>` naming the
 * field, and this one sits inside a form section that already has its own heading. That is
 * a layout question for whoever next works on this screen, not a correctness one; both
 * spellings mark both sides required, which is all the schema asks.
 *
 * Typed against the two fields it actually binds rather than against either whole form.
 * Both form value types include this pair structurally, so the annotation is true in both
 * contexts — and it needs no cast, which a generic over a union of the two would have.
 */
function LabelPair() {
  const { tr } = useDashboardIntl();
  return (
    <div className="grid gap-4 md:grid-cols-2">
      <FormInput<TaxonomyLabelValues> name="labelEn" label={tr('Label · English')} required />
      <FormInput<TaxonomyLabelValues>
        name="labelFa"
        label={tr('Label · Persian')}
        required
        dir="rtl"
        lang="fa"
        classNames={{ input: 'text-end' }}
      />
    </div>
  );
}
