import { cva } from 'class-variance-authority';

/**
 * The masthead's two single-button switches (prompt 20) — the theme button and the
 * language button. Both replaced a `ds/TabSwitch` of two segments with one square hairline
 * button that names or draws the OTHER state: the language button reads the language it
 * switches TO, the theme button shows the icon of the theme it switches TO.
 *
 * ═══ WHY THE BOX IS ON A WRAPPING `<span>`, NOT ON THE CONTROL ════════════════════
 * The same wall `variants/tab-switch.ts` documents: the public site's ported `base.css`
 * resets `button` UNLAYERED (`color: inherit; background: none; border: 0; padding: 0;
 * font: inherit`) and sets `a { color: inherit }` UNLAYERED too, and an unlayered
 * declaration beats every Tailwind utility — utilities live in `@layer utilities` —
 * whatever the specificity. A `border-rule` or `text-t-lo` on the `<button>` or the `<a>`
 * itself would simply lose. So the border, the size and the colour are on the span; the
 * control inside it only lays out (`inline-flex size-full items-center justify-center`,
 * none of which `base.css` resets) and inherits the span's colour through the very same
 * `color: inherit` rule that would otherwise have erased it.
 *
 * `rounded-control` is `0` (`globals.css`): square, like every other control in this
 * design. `h-7 min-w-9` is the old `ds/TabSwitch` track's own size, kept so the masthead's
 * row height does not change.
 */
export const mastheadSwitchVariants = cva(
  [
    'relative inline-flex h-7 min-w-9 shrink-0 items-center justify-center',
    'transition-colors duration-[var(--d-xs)] ease-out-kavan',
  ],
  {
    variants: {
      /**
       * `chip` is the masthead's: a hairline square on `bg-s-3`, the accent on hover. ~~(prompt
       * 36: in the light theme `--s-3` IS the business card's sage …)~~ Since prompt 38 `--s-3`
       * is a neutral grey in both themes, so the chip is a raised grey square.
       *
       * `plain` (prompt 37) is the viewer rail's copy: no border, no background, no radius —
       * exactly the rail's Details and All photographs icons (`.lbx-rail__btn`), `--t-lo` at
       * rest and `--t-hi` on hover. The focus ring is the control's, in both.
       */
      surface: {
        chip: 'rounded-control border border-rule bg-s-3 text-t-lo hover:border-a-1 hover:text-a-1',
        plain: 'text-t-lo hover:text-t-hi',
      },
    },
    defaultVariants: { surface: 'chip' },
  },
);

export type MastheadSwitchSurface = 'chip' | 'plain';

export const mastheadSwitchControlVariants = cva([
  'inline-flex size-full items-center justify-center gap-1',
  'text-fs-xs tracking-mid-kavan uppercase',
  'outline-none focus-visible:outline-1 focus-visible:outline-offset-2 focus-visible:outline-a-1',
]);
