// src/modules/dashboard/components/CreditRowsField.tsx
/**
 * THE FACT ROWS EDITOR (prompt 21) — "Lead Architect: Mansoureh Moslehi", as many rows as a
 * record needs, on the project, design-work and media forms.
 *
 * Each row is a LABEL chosen from `fact_labels` (managed under "Fact labels") plus a value in
 * English and a value in Persian. The rows render under the fixed rows of the record's facts
 * table on its detail page, in this order.
 *
 * ─── WHY A NEW FIELD AND NOT `RepeatableGroupField` ───────────────────────────────
 * `RepeatableGroupField` is the one generic array-of-objects editor here and AGENTS.md
 * (prompt 7) asks for a reason before a second one appears. There are two, and neither is a
 * prop away:
 *
 *  1. **A column is a SELECT.** Its columns are text inputs and nothing else; a label typed
 *     by hand is exactly the free text these rows replace, and would match no label.
 *  2. **The rows are ORDERED.** It has no reordering, and the order of these rows is the
 *     order of the table on the page. Reordering is `SortableList` with
 *     `commit: { to: 'form', move }`, exactly as `GalleryField` does it — the order moves
 *     with the unsaved values and is written by the same save.
 *
 * It is also ONE list for both languages (a row holds both values), where
 * `RepeatableGroupField` is mounted twice, once per locale — the difference between the new
 * `credits` column and the old free-text `facts_en` / `facts_fa`.
 *
 * ─── THE OPTIONS ──────────────────────────────────────────────────────────────────
 * Every VISIBLE label. A HIDDEN label is offered only on a row that already uses it, marked
 * "(hidden)", so opening and saving a record never silently rewrites a row whose label the
 * owner took off the site — the rule `withCurrentValues` applies to the taxonomy selects. A
 * row naming a label that no longer exists shows it as missing, and the save is refused at
 * the server until it is changed.
 *
 * ─── A ROW IN ONE LANGUAGE IS ALLOWED, AND MARKED (prompt 24, D1) ─────────────────
 * A row needs a label and AT LEAST ONE value; one with a single side filled shows on that
 * language's page only (`resolveCredits` drops the empty side). Under such a row this prints
 * "Shown in English only" or "Shown in Persian only", so the owner can find the one-sided rows
 * the imported data brought in — ساخت without "Construction Developer", say — and fill the
 * other side without the form refusing to save meanwhile.
 */
'use client';
import { useId } from 'react';
import {
  useController,
  useFieldArray,
  useFormContext,
  useWatch,
  type FieldValues,
  type Path,
} from 'react-hook-form';
import { Button, Input, Label, Select, type SelectOption } from '@/common/components/ds';
import {
  FormDescription,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@/common/components/form';
import type { FactLabelRow } from '@/common/schemas/fact-label';
import { EMPTY_CREDIT_ROW } from '../schemas/credit-form';
import { SortableDragHandle, SortableList } from './SortableList';
import { useDashboardIntl } from '../i18n/DashboardIntlProvider';
import type { DashboardIntl } from '../i18n/translate';

export interface CreditRowsFieldProps<TValues extends FieldValues> {
  name: Path<TValues>;
  /** Every fact label, hidden ones included, read by the ROUTE — a client form cannot import a service. */
  labels: readonly FactLabelRow[];
  label: React.ReactNode;
  description?: React.ReactNode;
}

/** A label's text in the dashboard's own language — the select speaks the interface's. */
function labelText(label: FactLabelRow, intl: Pick<DashboardIntl, 'isRTL'>): string {
  return (intl.isRTL ? label.labelFa : label.labelEn) || label.labelEn;
}

export function CreditRowsField<TValues extends FieldValues>({
  name,
  labels,
  label,
  description,
}: CreditRowsFieldProps<TValues>) {
  const intl = useDashboardIntl();
  const { tr } = intl;
  const form = useFormContext<TValues>();
  const { fields, append, remove, move } = useFieldArray({
    control: form.control,
    name: name as never,
  });
  // The label each row currently names, so a drag handle and an announcement can say
  // "Lead Architect" rather than "fact 3".
  const rows = (useWatch({ control: form.control, name }) ?? []) as {
    labelId?: number;
    valueEn?: string;
    valueFa?: string;
  }[];
  const byId = new Map(labels.map(item => [item.id, item]));

  return (
    <FormField
      name={name}
      control={form.control}
      render={() => (
        <FormItem>
          <FormLabel>{label}</FormLabel>
          {description && <FormDescription>{description}</FormDescription>}

          <div className="flex flex-col gap-4">
            {fields.length === 0 && (
              <p className="text-fs-xs tracking-flat-kavan text-t-xlo">
                {tr('No facts yet. The table shows only the filters until one is added.')}
              </p>
            )}

            <SortableList<string>
              id={`credits-${String(name)}`}
              variant="block"
              itemNoun={tr('fact')}
              commit={{ to: 'form', move: (from, to) => move(from, to) }}
              items={fields.map((field, index) => {
                const chosen = byId.get(rows[index]?.labelId ?? 0);
                const hasEn = (rows[index]?.valueEn ?? '').trim() !== '';
                const hasFa = (rows[index]?.valueFa ?? '').trim() !== '';
                // One side filled: allowed (D1), and said out loud, so it can be found.
                const oneSided =
                  hasEn && !hasFa
                    ? tr('Shown in English only')
                    : hasFa && !hasEn
                      ? tr('Shown in Persian only')
                      : null;
                return {
                  id: field.id,
                  name: chosen
                    ? labelText(chosen, intl)
                    : tr('fact {number}', { number: index + 1 }),
                  className: 'flex flex-col gap-3 border border-rule bg-s-1 p-3',
                  children: (
                    <>
                      <div className="flex items-center justify-between gap-3">
                        <p className="text-fs-xs tracking-mid-kavan text-t-lo uppercase">
                          {tr('Fact {number}', { number: index + 1 })}
                        </p>
                        <div className="flex items-center gap-1">
                          <SortableDragHandle />
                          <Button
                            variant="ghost"
                            size="sm"
                            type="button"
                            onClick={() => remove(index)}
                            aria-label={tr('Remove fact {number}', { number: index + 1 })}
                          >
                            {tr('Remove')}
                          </Button>
                        </div>
                      </div>

                      <CreditLabelSelect<TValues>
                        name={`${name}.${index}.labelId` as Path<TValues>}
                        labels={labels}
                      />

                      {/* The two values side by side, Persian in its own direction and
                          language — the treatment `LocaleFieldPair` gives every pair. */}
                      <div className="grid gap-3 md:grid-cols-2">
                        <CreditValueInput<TValues>
                          name={`${name}.${index}.valueEn` as Path<TValues>}
                          label={tr('Value · English')}
                        />
                        <CreditValueInput<TValues>
                          name={`${name}.${index}.valueFa` as Path<TValues>}
                          label={tr('Value · Persian')}
                          dir="rtl"
                          lang="fa"
                        />
                      </div>

                      {oneSided && (
                        <p className="text-fs-xs tracking-flat-kavan text-t-lo">{oneSided}</p>
                      )}
                    </>
                  ),
                };
              })}
            />
          </div>

          <Button
            variant="ghost"
            size="sm"
            type="button"
            onClick={() => append({ ...EMPTY_CREDIT_ROW } as never)}
            className="self-start"
          >
            {tr('Add fact')}
          </Button>

          {/* A server 422 about any row lands here: `z.flattenError` collapses
              `credits.2.valueFa` onto the top-level `credits` key. */}
          <FormMessage />
        </FormItem>
      )}
    />
  );
}

/**
 * The row's label, as a `ds/Select`.
 *
 * The form value is a NUMBER and a select holds a string, so the conversion happens here, at
 * the control, and nowhere else — see `../schemas/credit-form`. `0` is "not chosen" and
 * renders the placeholder.
 *
 * Its own small component with its own `Label`, not a `FormSelect`, for the reason
 * `GalleryField`'s alt inputs give: a `FormItem` inside this field's `FormItem` would give
 * the row two `aria-describedby` chains.
 */
function CreditLabelSelect<TValues extends FieldValues>({
  name,
  labels,
}: {
  name: Path<TValues>;
  labels: readonly FactLabelRow[];
}) {
  const intl = useDashboardIntl();
  const { tr } = intl;
  const form = useFormContext<TValues>();
  const { field, fieldState } = useController({ control: form.control, name });
  const inputId = useId();
  const current = typeof field.value === 'number' ? field.value : 0;

  const options: SelectOption[] = labels.flatMap(item => {
    if (item.visible) return [{ value: String(item.id), label: labelText(item, intl) }];
    // A hidden label stays selectable on the row that already names it, and says so.
    return item.id === current
      ? [
          {
            value: String(item.id),
            label: tr('{label} (hidden)', { label: labelText(item, intl) }),
          },
        ]
      : [];
  });
  if (current > 0 && !labels.some(item => item.id === current)) {
    options.push({ value: String(current), label: tr('Missing label #{id}', { id: current }) });
  }

  return (
    <div className="flex flex-col gap-1">
      <Label htmlFor={inputId} required>
        {tr('Label')}
      </Label>
      <Select
        id={inputId}
        name={field.name}
        value={current > 0 ? String(current) : ''}
        onValueChange={value => field.onChange(Number(value))}
        options={options}
        placeholder={tr('Choose a fact label')}
        error={fieldState.error ? true : undefined}
        triggerProps={{ onBlur: field.onBlur, ref: field.ref }}
      />
      {fieldState.error?.message && (
        <span className="text-fs-xs tracking-flat-kavan text-danger">
          {tr(String(fieldState.error.message))}
        </span>
      )}
    </div>
  );
}

/**
 * One value box, labelled — see `GalleryField`'s `GalleryAltInput`. Not marked required since
 * prompt 24: a row needs a value in AT LEAST ONE language, which no single box's asterisk can
 * say; the row's own message does (`../schemas/credit-form`).
 */
function CreditValueInput<TValues extends FieldValues>({
  name,
  label,
  dir,
  lang,
}: {
  name: Path<TValues>;
  label: string;
  dir?: 'rtl';
  lang?: string;
}) {
  const { tr } = useDashboardIntl();
  const form = useFormContext<TValues>();
  const inputId = useId();
  const error = form.getFieldState(name, form.formState).error;

  return (
    <div className="flex flex-col gap-1">
      <Label htmlFor={inputId}>{label}</Label>
      <Input
        {...form.register(name)}
        id={inputId}
        dir={dir}
        lang={lang}
        aria-invalid={Boolean(error)}
        classNames={{ input: dir === 'rtl' ? 'text-end' : undefined }}
      />
      {error?.message && (
        <span className="text-fs-xs tracking-flat-kavan text-danger">
          {tr(String(error.message))}
        </span>
      )}
    </div>
  );
}
