// src/common/components/lightbox/side-context.ts
/**
 * What the viewer's sidebar (prompt 19) and its header row (prompt 22) read from their
 * `LightboxGroup`.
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
import { createContext, type MouseEvent, type ReactNode } from 'react';
import type { SlideImage } from 'yet-another-react-lightbox';
import type { Locale } from '@/common/schemas/locale';

/** The sidebar content one detail page registers. See `LightboxAside`. */
export interface AsideEntry {
  /** The record's title: the sidebar's heading and its region's accessible name. */
  title: string;
  /**
   * The page's own back link — the same href and words its `BackLink` above the title has
   * ("All projects", "All works", "All entries"). The sidebar's panel starts with it, in
   * both views (prompt 33).
   */
  back: { href: string; label: string };
  /** Server-rendered markup: the heading, the facts and the description. */
  content: ReactNode;
}

/**
 * The masthead's two switches, repeated in the rail (prompt 33): the same words
 * `Masthead` gives them. Optional on `SideLabels`: a surface that passes none (the
 * dashboard) gets no switches in the rail.
 */
export interface SideSwitchLabels {
  theme?: { label: string; toLight: string; toDark: string };
  languages?: { current: Locale; names: Record<Locale, string> };
  /**
   * The brand's link home, at the top of the sidebar (prompt 37): the masthead's words —
   * `brand.name`, the link's `${brand.name} — ${ui.home}` and the locale's home. Left out
   * (the dashboard), no logo renders.
   */
  brand?: { name: string; label: string; href: string };
}

/** What the sidebar shows: the record's details, or a grid of every photograph. */
export type SideView = 'details' | 'grid';

/** The rail's two buttons, and the "3 of 12" of the grid cells and the header, translated by the layout. */
export interface SideLabels extends SideSwitchLabels {
  details: string;
  allPhotos: string;
  /** The word between two numbers — the counter's own separator. */
  of: string;
}

export interface LightboxSideValue {
  /** The registered sidebar, or `null` when the page registered none. */
  aside: AsideEntry | null;
  view: SideView;
  setView: (view: SideView) => void;
  /** The open set, as the carousel holds it, and the slide it is showing. */
  slides: readonly SlideImage[];
  index: number;
  /** Move the carousel to `index`. */
  show: (index: number) => void;
  /**
   * The sidebar's back link was pressed (prompt 33): close the viewer. A viewer opened with
   * an `onClose` cancels the link's navigation and lets `onClose` lead away instead; any
   * other lets the link navigate. A modified or non-primary click is left alone (a new tab).
   */
  followBack: (event: MouseEvent<HTMLAnchorElement>) => void;
  /**
   * The sidebar's logo was pressed (prompt 37): close the viewer and let the link go home.
   * Unlike `followBack`, a viewer's `onClose` does NOT run — it leads back to the list, and
   * the visitor asked for the home page. A modified or non-primary click is left alone.
   */
  followHome: (event: MouseEvent<HTMLAnchorElement>) => void;
  labels: SideLabels;
  /** The page's locale: `fa` puts Persian digits in the header's counter. */
  locale?: string;
}

export const LightboxSideContext = createContext<LightboxSideValue | null>(null);
