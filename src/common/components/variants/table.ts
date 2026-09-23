// src/common/components/variants/table.ts
import { cva, type VariantProps } from 'class-variance-authority';

/**
 * The dashboard table.
 *
 * It reproduces the `.rows` / `.row` treatment the ported `panel.css` already
 * uses for the media and design lists — hairline rules top and bottom, no
 * vertical borders, uppercase tracked headers, a barely-there hover wash. The
 * public archive and the dashboard that edits it should look like one thing.
 *
 * ═══ `relative` IS WHAT KEEPS A PHONE FROM SCROLLING SIDEWAYS (prompt 16) ══════════
 * `ui/table` wraps the table in an `overflow-x-auto` box so a wide table scrolls inside
 * itself, not the page. That only clips what the box CONTAINS for positioning, and the box
 * is not positioned — so an absolutely positioned cell descendant (the `sr-only` "Actions"
 * header every list screen has, the `sr-only` "(unread)" marker) resolved its containing
 * block OUTSIDE the scroller, escaped the clip, and sat at its static position at the far
 * end of the table: at 360px the projects list measured 727px wide and the whole document
 * scrolled sideways. A positioned `<table>` is the containing block for everything in it,
 * and it is INSIDE the scroller, so those boxes are clipped and scroll with their column.
 * Set here, not on the wrapper, because `ui/` is regenerable and would lose it.
 */
export const tableVariants = cva('relative w-full border-collapse text-start', {
  variants: {
    density: {
      comfortable: '[&_td]:py-4 [&_th]:py-3',
      compact: '[&_td]:py-2 [&_th]:py-2',
    },
  },
  defaultVariants: { density: 'comfortable' },
});

export const tableHeadVariants = cva(
  'border-b border-rule text-fs-xs tracking-mid-kavan text-t-lo uppercase',
);

export const tableRowVariants = cva(
  'border-b border-rule transition-colors duration-[var(--d-xs)] ease-out-kavan',
  {
    variants: {
      interactive: {
        // rgba(244,239,231,0.022) is what `.row:hover` uses in panel.css; the
        // token ramp has no step that faint, and inventing one for a single
        // hover wash would add a token nothing else could use.
        true: 'cursor-pointer hover:bg-t-hi/[0.022]',
        false: '',
      },
      selected: {
        true: 'bg-s-3',
        false: '',
      },
    },
    defaultVariants: { interactive: false, selected: false },
  },
);

export const tableCellVariants = cva(
  'px-3 align-baseline text-fs-sm text-t-md first:ps-0 last:pe-0',
);

export type TableVariantProps = VariantProps<typeof tableVariants>;
export type TableRowVariantProps = VariantProps<typeof tableRowVariants>;
