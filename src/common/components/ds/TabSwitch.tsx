// src/common/components/ds/TabSwitch.tsx
/**
 * THE public API for a segmented "tab" switch: a small set of mutually exclusive choices,
 * the current one filled.
 *
 * NOT an ARIA tablist. `role="tablist"` promises tab panels and arrow-key roving focus, and a
 * switch whose segments NAVIGATE (the language switch: each locale is a URL) has neither —
 * announcing it as tabs would describe controls that do not exist. It is a named `group`,
 * and the current segment says so with `aria-current`, which is what a link to the current
 * page is.
 *
 * `asChild` on an item renders the caller's element (a `<Link>`) as the control inside the
 * segment, so a navigation keeps its href, prefetch and middle-click. Without it the item is
 * a `type="button"`. The style split between segment and control is explained in
 * `variants/tab-switch.ts`.
 *
 * `announce="pressed"` (prompt 17) is for a switch whose segments SET something rather than
 * go somewhere — the theme switch. Its items are toggle buttons, so the active one is
 * `aria-pressed="true"`, every other one `aria-pressed="false"`, and none is `aria-current`:
 * "current" means "the page you are on", which a theme is not. The default stays
 * `"current"`, so the two existing switches are unchanged.
 */
'use client';
import * as React from 'react';
import { Slot } from 'radix-ui';
import {
  tabSwitchControlVariants,
  tabSwitchSegmentVariants,
  tabSwitchVariants,
} from '@/common/components/variants/tab-switch';
import { cn } from '@/common/lib/utils';

export interface TabSwitchProps extends Omit<React.ComponentProps<'span'>, 'role'> {
  /** The group's accessible name — required, because a row of "EN / FA" names nothing. */
  'aria-label': string;
}

export function TabSwitch({ className, children, ...props }: TabSwitchProps) {
  return (
    <span role="group" className={cn(tabSwitchVariants(), className)} {...props}>
      {children}
    </span>
  );
}

export interface TabSwitchItemProps extends Omit<React.ComponentProps<'button'>, 'className'> {
  /** The segment the reader is on. Fills it and sets `aria-current` (or `aria-pressed`). */
  active?: boolean;
  /**
   * How the active state is announced: `'current'` (a link to where you are, the default) or
   * `'pressed'` (a toggle button; every item then carries `aria-pressed`, true or false).
   */
  announce?: 'current' | 'pressed';
  /** Render the child element (a link) as the control instead of a `<button>`. */
  asChild?: boolean;
  /** Applied to the SEGMENT, the outer box; merged last so an override wins. */
  className?: string;
}

export function TabSwitchItem({
  active = false,
  announce = 'current',
  asChild = false,
  className,
  children,
  ...props
}: TabSwitchItemProps) {
  const Control = asChild ? Slot.Root : 'button';

  return (
    <span
      data-state={active ? 'active' : 'inactive'}
      className={cn(tabSwitchSegmentVariants({ active }), className)}
    >
      <Control
        type={asChild ? undefined : (props.type ?? 'button')}
        aria-current={announce === 'current' && active ? 'true' : undefined}
        aria-pressed={announce === 'pressed' ? active : undefined}
        className={tabSwitchControlVariants()}
        {...props}
      >
        {children}
      </Control>
    </span>
  );
}
