// src/common/components/variants/tab-switch.ts
import { cva, type VariantProps } from 'class-variance-authority';

/**
 * The tab switch — a hairline track holding two or more segments, the current one filled.
 *
 * ═══ WHY THE COLOUR IS ON THE SEGMENT AND NOT ON THE CONTROL ════════════════════
 * A segment is a `<span>` that paints, around the element that acts (a link or a button),
 * which only lays out. That split is forced, not chosen: the public site's ported
 * `base.css` declares `a { color: inherit }` UNLAYERED, and an unlayered declaration beats
 * every Tailwind utility — utilities live in `@layer utilities` — whatever the specificity.
 * A `text-s-0` on the anchor itself would simply lose. On the span it wins, and the anchor
 * inherits it through that very rule. Padding and height are not declared by `base.css`, so
 * they stay on the control, where they make the whole segment the hit area.
 *
 * `rounded-control` is `0` (see `globals.css`): the switch is cut square like every other
 * control, a filled well rather than a pill.
 */
export const tabSwitchVariants = cva(
  'inline-flex shrink-0 items-center gap-px rounded-control border border-rule bg-s-1 p-0.5',
);

export const tabSwitchSegmentVariants = cva(
  [
    'inline-flex rounded-control text-fs-xs tracking-mid-kavan uppercase',
    'transition-colors duration-[var(--d-xs)] ease-out-kavan',
  ],
  {
    variants: {
      active: {
        true: 'bg-a-1 text-s-0',
        false: 'text-t-lo hover:bg-s-3 hover:text-t-hi',
      },
    },
    defaultVariants: { active: false },
  },
);

export const tabSwitchControlVariants = cva([
  'inline-flex h-7 min-w-9 items-center justify-center px-2.5 leading-none',
  'outline-none focus-visible:outline-1 focus-visible:outline-offset-2 focus-visible:outline-a-1',
]);

export type TabSwitchSegmentVariantProps = VariantProps<typeof tabSwitchSegmentVariants>;
