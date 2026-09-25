// src/modules/dashboard/components/FilterAxisFields.tsx
/**
 * THE FILTERS SECTION of the project, design-work and media forms (prompt 24): one control per
 * axis of the subject, in axis order.
 *
 *  - `multi`  -> `FormCheckboxGroup` at `filters.<key>` (a project's types)
 *  - `single` -> `FormSelect` at `filters.<key>.0` (status, scale, category, kind)
 *  - `year`   -> a numeric `FormInput` at `filters.<key>.0`
 *
 * The path is `filterFieldName`'s, the one the error allow-list and the server's 422 use, so
 * a message always lands on the control that shows the axis. See `../schemas/filters-form`.
 *
 * ─── WHICH AXES ───────────────────────────────────────────────────────────────────
 * Every VISIBLE axis, plus a HIDDEN one the record already holds a value on, marked
 * "(hidden)" — `CreditRowsField`'s rule for a hidden label, so opening and saving a record
 * never rewrites it. A required axis is marked required only while it is visible: a hidden
 * axis is never required (`filterIssues`).
 *
 * ─── WHICH OPTIONS ────────────────────────────────────────────────────────────────
 * `axisOptions` + `withCurrentValues`, as the fixed selects had: every declared term (hidden
 * ones marked), plus whatever this record holds that no term declares, so a select never
 * renders blank on a stored value and a save never rewrites a field nobody touched.
 *
 * ─── AN OPTIONAL SINGLE AXIS CAN BE CLEARED ───────────────────────────────────────
 * A select has no "nothing" item — the Radix primitive refuses an empty value — so once an
 * optional single axis ("Region") has a value it could never be taken off again, and an axis
 * in use cannot be deleted. A "Clear" button beside it sets the axis back to `[]`. A required
 * axis has none: it must hold a value. A year is an input, which the editor simply empties.
 *
 * One component, three forms — the reuse `index.ts` asks for, rather than three copies of
 * the same switch over the kind.
 */
'use client';
import { useFormContext, useWatch, type FieldValues, type Path } from 'react-hook-form';
import { Button } from '@/common/components/ds';
import { FormInput, FormSelect } from '@/common/components/form';
import type { FilterAxisRow } from '@/common/schemas/filter-axis';
import type { RecordFilters } from '@/common/schemas/filters';
import type { TaxonomyTermRow } from '@/common/schemas/taxonomy';
import { withCurrentValues } from '@/common/utils/taxonomy';
import { axisOptions, toControlOptions } from '../lib/taxonomy-options';
import { filterFieldName, formAxes } from '../schemas/filters-form';
import { FormCheckboxGroup } from './FormCheckboxGroup';
import { useDashboardIntl } from '../i18n/DashboardIntlProvider';

export interface FilterAxisFieldsProps {
  /** Every axis of the subject, hidden ones included, in axis order — read by the ROUTE. */
  axes: readonly FilterAxisRow[];
  /** Every term of the subject, hidden ones included — read by the ROUTE. */
  terms: readonly TaxonomyTermRow[];
  /** The record's stored values, `{}` on a create: they decide which hidden axes show. */
  current: RecordFilters;
}

export function FilterAxisFields<TValues extends FieldValues>({
  axes,
  terms,
  current,
}: FilterAxisFieldsProps) {
  const intl = useDashboardIntl();
  const { tr, isRTL } = intl;
  const shown = formAxes(axes, current);

  if (shown.length === 0) {
    return (
      <p className="text-fs-xs tracking-flat-kavan text-t-xlo">
        {tr('No filters yet. Add one in the filter editor above the list.')}
      </p>
    );
  }

  return (
    <div className="grid gap-4 md:grid-cols-2">
      {shown.map(axis => {
        const name = (isRTL && axis.labelFa.trim()) || axis.labelEn;
        const label = axis.visible ? name : tr('{label} (hidden)', { label: name });
        const required = axis.visible && axis.required;
        const path = filterFieldName(axis) as Path<TValues>;

        if (axis.kind === 'year') {
          return (
            <FormInput<TValues>
              key={axis.key}
              name={path}
              dir="ltr"
              label={label}
              type="number"
              inputMode="numeric"
              required={required}
            />
          );
        }

        const options = toControlOptions(
          withCurrentValues(axisOptions(terms, axis.key, intl), current[axis.key] ?? []),
          intl,
        );

        if (axis.kind === 'multi') {
          return (
            // A checkbox group takes the full row: its options wrap, a select's do not.
            <div key={axis.key} className="md:col-span-2">
              <FormCheckboxGroup<TValues>
                name={path}
                label={label}
                required={required}
                options={options}
                description={tr('A record can carry more than one.')}
              />
            </div>
          );
        }

        return (
          <div key={axis.key} className="flex items-end gap-2">
            <div className="min-w-0 flex-1">
              <FormSelect<TValues>
                name={path}
                label={label}
                options={options}
                required={required}
              />
            </div>
            {!required && <ClearAxis<TValues> axisKey={axis.key} label={label} />}
          </div>
        );
      })}
    </div>
  );
}

/**
 * Takes an optional single axis's value off the record — the one thing its select cannot do.
 * Rendered only while there is a value to clear; it writes `[]` to the axis's LIST, so the
 * select falls back to its placeholder and the save stores no key.
 */
function ClearAxis<TValues extends FieldValues>({
  axisKey,
  label,
}: {
  axisKey: string;
  label: string;
}) {
  const { tr } = useDashboardIntl();
  const form = useFormContext<TValues>();
  const list = `filters.${axisKey}` as Path<TValues>;
  const current = useWatch({ control: form.control, name: list }) as unknown;
  const hasValue = Array.isArray(current) && current.some(value => value !== '');
  if (!hasValue) return null;

  return (
    <Button
      type="button"
      variant="ghost"
      size="sm"
      aria-label={tr('Clear {label}', { label })}
      onClick={() =>
        form.setValue(list, [] as never, {
          shouldDirty: true,
          shouldValidate: true,
        })
      }
    >
      {tr('Clear')}
    </Button>
  );
}
