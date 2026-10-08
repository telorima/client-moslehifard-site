// src/modules/dashboard/components/DetailLayoutField.tsx
/**
 * THE PAGE'S LAYOUT (prompt 28) — the "Layout" select and, for the vertical layout only, the
 * "Section order" list. Shared by `DesignWorkForm` and `MediaForm`; each hands in its own
 * section labels, keyed by `DESIGN_SECTION_KEYS` / `MEDIA_SECTION_KEYS`.
 *
 * ─── A SELECT, LIKE THE FORMS' OTHER CHOICES ──────────────────────────────────────
 * Every choice these editors offer is a `FormSelect` (the related project, each filter), and
 * the ds `TabSwitch` is the site's navigation / theme switch, not a form control. So the
 * layout is a `FormSelect` too, bound to `layout` through react-hook-form like every field.
 *
 * ─── THE ORDER LIST: BUTTONS, NOT A DRAG ──────────────────────────────────────────
 * One row per section: its position, its label, and "Up" / "Down" (ds `Button`), each named
 * for its section and direction ("Move Description up"), disabled at the ends. A move writes
 * the whole new order to `sectionOrder` with `field.onChange` — nothing is posted until the
 * record is saved — and the focus STAYS ON THE MOVED ROW: its button in the same direction,
 * or the other one when the row has reached an end and that button is now disabled. A polite
 * live region says where the section landed. No drag library: five or six rows reorder in a
 * press or two, and the buttons are the keyboard path a drag handle would need anyway.
 *
 * ─── HIDDEN, NOT CLEARED, FOR "SPLIT" ─────────────────────────────────────────────
 * The split layout fixes where each section goes, so the list is not rendered while "split"
 * is chosen. The order stays in the form's values and is saved as it was, so switching back
 * to "vertical" shows the order the owner set.
 */
'use client';
import { useEffect, useRef, useState } from 'react';
import { useFormContext, useWatch } from 'react-hook-form';
import { Button } from '@/common/components/ds';
import {
  FormDescription,
  FormField,
  FormItem,
  FormMessage,
  FormSelect,
} from '@/common/components/form';
import type { DetailLayout } from '@/common/schemas/detail-layout';
import { useDashboardIntl } from '../i18n/DashboardIntlProvider';

/** The two fields this component owns, whatever else the editor's values hold. */
interface LayoutValues<K extends string> {
  layout: DetailLayout;
  sectionOrder: K[];
}

type Direction = 'up' | 'down';

export interface DetailLayoutFieldProps<K extends string> {
  /** Each section's name in the interface language, keyed by the entity's section keys. */
  sectionLabels: Readonly<Record<K, string>>;
}

export function DetailLayoutField<K extends string>({ sectionLabels }: DetailLayoutFieldProps<K>) {
  const { tr } = useDashboardIntl();
  const { control } = useFormContext<LayoutValues<K>>();
  const layout = useWatch({ control, name: 'layout' });

  return (
    <>
      <div className="grid gap-4 md:grid-cols-2">
        <FormSelect<LayoutValues<K>>
          name="layout"
          label={tr('Layout')}
          options={[
            { value: 'vertical', label: tr('Vertical') },
            { value: 'split', label: tr('Two columns') },
          ]}
          description={tr(
            'Vertical: one column, the sections in the order below. Two columns: the photographs, the facts and the text on one side, the PDF or the videos on the other — without a PDF or videos the page stays vertical.',
          )}
        />
      </div>

      {layout === 'vertical' && <SectionOrderList<K> sectionLabels={sectionLabels} />}
    </>
  );
}

function SectionOrderList<K extends string>({ sectionLabels }: DetailLayoutFieldProps<K>) {
  const { tr, num } = useDashboardIntl();
  const { control } = useFormContext<LayoutValues<K>>();
  const buttons = useRef(new Map<string, HTMLButtonElement>());
  /** The button to focus once the moved row has re-rendered — a ref, so no extra render. */
  const pendingFocus = useRef<{ key: K; direction: Direction } | null>(null);
  const [announcement, setAnnouncement] = useState('');
  const order = useWatch({ control, name: 'sectionOrder' });

  // After a move: back onto the moved row, same direction unless that end is now disabled.
  useEffect(() => {
    const pending = pendingFocus.current;
    if (!pending) return;
    pendingFocus.current = null;
    const index = order.indexOf(pending.key);
    const atEnd = pending.direction === 'up' ? index === 0 : index === order.length - 1;
    const direction: Direction = atEnd
      ? pending.direction === 'up'
        ? 'down'
        : 'up'
      : pending.direction;
    buttons.current.get(`${pending.key}:${direction}`)?.focus();
  }, [order]);

  return (
    <FormField
      name="sectionOrder"
      control={control}
      render={({ field }) => {
        const move = (index: number, direction: Direction) => {
          const target = direction === 'up' ? index - 1 : index + 1;
          const key = field.value[index];
          const other = field.value[target];
          if (key === undefined || other === undefined) return;
          const next = [...field.value];
          next[index] = other;
          next[target] = key;
          pendingFocus.current = { key, direction };
          field.onChange(next);
          setAnnouncement(
            tr('{section}: position {position} of {total}', {
              section: sectionLabels[key],
              position: target + 1,
              total: next.length,
            }),
          );
        };

        return (
          <FormItem>
            <fieldset className="flex flex-col gap-2 border-0 p-0">
              <legend className="mb-1 text-fs-xs tracking-mid-kavan text-t-lo uppercase">
                {tr('Section order')}
              </legend>
              <FormDescription>
                {tr(
                  'The sections of the public page, top to bottom, under the title. Move a section up or down with its buttons; the order is saved with the record.',
                )}
              </FormDescription>

              <ol className="flex flex-col border-t border-rule">
                {field.value.map((key, index) => {
                  const label = sectionLabels[key];
                  return (
                    <li
                      key={key}
                      className="flex items-center gap-3 border-b border-rule py-2"
                      data-section={key}
                    >
                      <span className="w-6 text-fs-xs tracking-mid-kavan text-t-xlo tabular-nums">
                        {num(index + 1)}
                      </span>
                      <span className="flex-1 text-fs-sm text-t-hi">{label}</span>
                      <Button
                        variant="outline"
                        size="sm"
                        ref={node => {
                          if (node) buttons.current.set(`${key}:up`, node);
                          else buttons.current.delete(`${key}:up`);
                        }}
                        aria-label={tr('Move {section} up', { section: label })}
                        disabled={index === 0}
                        onClick={() => move(index, 'up')}
                      >
                        {tr('Up')}
                      </Button>
                      <Button
                        variant="outline"
                        size="sm"
                        ref={node => {
                          if (node) buttons.current.set(`${key}:down`, node);
                          else buttons.current.delete(`${key}:down`);
                        }}
                        aria-label={tr('Move {section} down', { section: label })}
                        disabled={index === field.value.length - 1}
                        onClick={() => move(index, 'down')}
                      >
                        {tr('Down')}
                      </Button>
                    </li>
                  );
                })}
              </ol>
              <p className="sr-only" aria-live="polite">
                {announcement}
              </p>
            </fieldset>
            <FormMessage />
          </FormItem>
        );
      }}
    />
  );
}
