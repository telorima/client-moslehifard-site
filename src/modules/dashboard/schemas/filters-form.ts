// src/modules/dashboard/schemas/filters-form.ts
/**
 * The `filters` field's contract on the three record forms (prompt 24) — one control per
 * axis, written once here and spread into the project, design-work and media schemas, the
 * way `./credit-form` is.
 *
 * ─── THE FORM VALUE IS `Record<string, string[]>` ─────────────────────────────────
 * The same shape the column stores, so there is no conversion between the form, the
 * submission and the row. A `multi` axis binds its whole array to a checkbox group at
 * `filters.<key>`; a `single` or `year` axis binds its FIRST ITEM to a select or a number
 * input at `filters.<key>.0` — react-hook-form reads and writes an array index by path, so
 * the control holds a string while the value stays a list. `filterFieldName` is that
 * mapping, spelled once: the form's controls, its error allow-list and the server's 422 all
 * use it, so a message always lands on the control that shows the axis.
 *
 * ─── WHAT IS CHECKED WHERE ────────────────────────────────────────────────────────
 * The axes are rows, so the static schemas below check only the SHAPE (keys are axis-key
 * shaped; values are strings; an empty string is dropped on submission). The rules that
 * need the axes run in two places, with the same sentences:
 *
 *  - in the browser, `requireFilters(axes, …)` — refined onto the form schema by the form
 *    component, which has the axes as a prop — for what a person can get wrong: a required
 *    axis left empty, a year that is not one;
 *  - on the server, `checkFilters` (`../lib/taxonomy-guard`), which also refuses what only a
 *    crafted POST can send: a key that names no axis, two values on a single axis, a value
 *    that is not a term.
 */
import { z } from 'zod';
import {
  FILTER_AXIS_KEY_PATTERN,
  FILTER_YEAR_MAX,
  FILTER_YEAR_MIN,
  isFilterYear,
  type FilterAxisKind,
  type FilterAxisRow,
} from '@/common/schemas/filter-axis';
import type { RecordFilters } from '@/common/schemas/filters';

/* ── The field ────────────────────────────────────────────────────────────────── */

/**
 * The form half: axis-key-shaped keys and string lists — the SAME shape the submission
 * accepts, so the two schemas judge a payload alike (`__tests__/schema-agreement.test.ts`).
 * What the values must BE is checked against the axes by `requireFilters`.
 */
export const filtersFormField = z.record(
  z.string().regex(FILTER_AXIS_KEY_PATTERN),
  z.array(z.string()),
);

/**
 * The submission half: axis-key-shaped keys, string values, and every empty string and empty
 * list dropped — a cleared select or number input sends `['']`, and "no value" is stored as
 * no key, the same spelling migration 0008 wrote.
 */
export const filtersSubmissionField = z
  .record(z.string().regex(FILTER_AXIS_KEY_PATTERN), z.array(z.string()))
  .transform((filters): RecordFilters => {
    const out: RecordFilters = {};
    for (const [key, values] of Object.entries(filters)) {
      const kept = values.filter(value => value.trim() !== '');
      if (kept.length > 0) out[key] = kept;
    }
    return out;
  });

/* ── Where an axis's control lives ────────────────────────────────────────────── */

/**
 * The form path of an axis's control — `filters.type` for a checkbox group, `filters.status.0`
 * for a select or a year input. Also the key a 422 names, so the message lands on the control.
 */
export function filterFieldName(axis: { key: string; kind: FilterAxisKind }): `filters.${string}` {
  return axis.kind === 'multi' ? `filters.${axis.key}` : `filters.${axis.key}.0`;
}

/** The path of a `filterFieldName`, as zod addresses an issue. */
function issuePath(axis: { key: string; kind: FilterAxisKind }): (string | number)[] {
  return axis.kind === 'multi' ? ['filters', axis.key] : ['filters', axis.key, 0];
}

/**
 * The axes the form renders, in axis order: every VISIBLE axis, plus a HIDDEN one the record
 * already holds a value on — shown and marked, so opening and saving a record never rewrites
 * it (the rule `CreditRowsField` applies to a hidden label).
 */
export function formAxes(axes: readonly FilterAxisRow[], current: RecordFilters): FilterAxisRow[] {
  return axes.filter(axis => axis.visible || (current[axis.key]?.length ?? 0) > 0);
}

/* ── Values ───────────────────────────────────────────────────────────────────── */

/**
 * A record's stored values -> the form's. The value on every AXIS is carried through untouched
 * — a hidden axis's too, which the form renders marked (`formAxes`) — and every rendered axis
 * gets at least `[]`, because a field that starts `undefined` mounts uncontrolled.
 *
 * A key that names NO axis is not carried. The dashboard refuses to delete an axis a record
 * uses, so such a key can only come from a database shell; it filters nothing and shows
 * nowhere, and sending it back would make the record unsaveable with no control to fix it.
 * The save therefore drops it.
 */
export function toFilterFormValues(
  current: RecordFilters,
  axes: readonly FilterAxisRow[],
): Record<string, string[]> {
  const values: Record<string, string[]> = {};
  for (const axis of axes) {
    const list = current[axis.key];
    if (list) values[axis.key] = [...list];
  }
  for (const axis of formAxes(axes, current)) values[axis.key] ??= [];
  return values;
}

/**
 * A NEW record's values: a REQUIRED single axis opens on its first term (as status and scale
 * did before prompt 24 — "first" is the position the studio put it in), a required year axis on
 * this year, everything else empty. An optional axis is not pre-filled: a new axis defaults to
 * optional precisely so nothing is set on it that nobody chose.
 */
export function newFilterFormValues(
  axes: readonly FilterAxisRow[],
  firstTerm: (axisKey: string) => string | undefined,
): Record<string, string[]> {
  const values: Record<string, string[]> = {};
  for (const axis of axes.filter(item => item.visible)) {
    const initial =
      !axis.required || axis.kind === 'multi'
        ? undefined
        : axis.kind === 'year'
          ? String(new Date().getFullYear())
          : firstTerm(axis.key);
    values[axis.key] = initial === undefined ? [] : [initial];
  }
  return values;
}

/* ── The form-side rules ──────────────────────────────────────────────────────── */

/**
 * The browser's half of `checkFilters`: a required axis the form SHOWS must have a value, and a
 * year must be one. `label` names the axis in the interface language; the sentences are the
 * server's, so `fa.ts`'s patterns translate both.
 */
export function requireFilters(
  axes: readonly FilterAxisRow[],
  label: (axis: FilterAxisRow) => string,
) {
  return (values: { filters: Record<string, string[]> }, ctx: z.RefinementCtx): void => {
    for (const axis of formAxes(axes, values.filters)) {
      const given = (values.filters[axis.key] ?? []).filter(value => value.trim() !== '');
      if (given.length === 0) {
        if (axis.visible && axis.required) {
          ctx.addIssue({
            code: 'custom',
            path: issuePath(axis),
            message: `Choose a value for “${label(axis)}”.`,
          });
        }
        continue;
      }
      if (axis.kind === 'year' && !given.every(isFilterYear)) {
        ctx.addIssue({
          code: 'custom',
          path: issuePath(axis),
          message: `A four-digit year between ${FILTER_YEAR_MIN} and ${FILTER_YEAR_MAX}.`,
        });
      }
    }
  };
}
