// src/common/components/lightbox/side-context.ts
/**
 * What the viewer's sidebar reads from its `LightboxGroup` (prompt 19).
 *
 * Its own file for one reason: `LightboxGroup` renders `LightboxSide` (through
 * `render.controls`), and `LightboxSide` reads this context. Declaring it in either of the
 * two would make them import each other.
 *
 * The sidebar is rendered by the library INSIDE its portal, so it cannot take props from
 * the group directly; `render.controls` is a module constant (the option objects must be
 * the same objects on every render of the layout, AGENTS.md 16.2), and whatever changes
 * reaches the sidebar through this context instead.
 */
import { createContext, type ReactNode } from 'react';

/** The sidebar content one detail page registers. See `LightboxAside`. */
export interface AsideEntry {
  /** The record's title: the sidebar's heading and its region's accessible name. */
  title: string;
  /** Server-rendered markup: the heading, the facts and the description. */
  content: ReactNode;
}

export interface LightboxSideValue {
  /** The registered sidebar, or `null` when the page registered none. */
  aside: AsideEntry | null;
}

export const LightboxSideContext = createContext<LightboxSideValue>({ aside: null });
