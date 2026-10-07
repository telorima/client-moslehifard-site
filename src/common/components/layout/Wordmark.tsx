// src/common/components/layout/Wordmark.tsx
/**
 * The brand's link home: the logo tile in both inks and the name (prompt 37, extracted from
 * `Masthead`). Rendered by the masthead and, since prompt 37, at the top of the viewer's
 * sidebar (`LightboxSide`).
 *
 * The brand book's own logo tile, served as the file is: no recolouring, no mask, no
 * optimizer re-encode. BOTH inks are in the HTML and CSS shows one per theme (`route.css`,
 * keyed on `html[data-theme="light"]`): the theme is decided by the head script before first
 * paint, so a CSS switch is right from the first frame, where a JavaScript swap would flash
 * the wrong logo. `-3` (white "M" on a black square) is the one asset drawn light-on-dark;
 * `-2` is the same tile in dark ink. Each file has its own transparent margin, so each span
 * crops its own (see `route.css`). Their own class, not `.wordmark__glyph`: that one rotates
 * when a column opens and mirrors in Persian, neither of which a logo may do.
 *
 * ─── NO `id="home"`, NO `.wordmark`, BAKED IN ─────────────────────────────────────
 * The caller passes both. `Masthead` passes `id="home"` and `className="wordmark magnet"`, so
 * its markup is what it was; the sidebar passes neither. `motion/shell.ts` looks up `#home`,
 * and `motion/preload.ts` fades in the FIRST `.wordmark` — a second `#home` would be invalid
 * HTML, and a second `.wordmark` a target for that motion code.
 *
 * No hooks and no server-only import, so a Server Component (the masthead) and a client leaf
 * (the sidebar) can both render it; it takes every word as a prop.
 */
import Image from 'next/image';
import Link from 'next/link';
import type { MouseEventHandler } from 'react';

/**
 * The logo tile in each ink. The file names have a space in them, so the URLs spell it
 * encoded. `-3` is a white "M" on a black tile, for the dark theme; `-2` is the same mark
 * and the same 313px tile with the "M" knocked out to transparent, for the light theme.
 */
const LOGO_ON_DARK = { src: '/assets/Moslehi%20LOGO-3.png', width: 457, height: 468 };
const LOGO_ON_LIGHT = { src: '/assets/Moslehi%20LOGO-2.png', width: 454, height: 495 };

export interface WordmarkProps {
  /** The locale's home, `localeHref(locale)`. */
  href: string;
  /** `brand.name` — the visible name beside the tile. */
  name: string;
  /** The link's accessible name: `${brand.name} — ${ui.home}`. */
  label: string;
  className?: string;
  /** The masthead's `home`; nobody else passes one (see the header). */
  id?: string;
  /** The masthead's logo is above the fold on every page; the sidebar's is not preloaded. */
  priority?: boolean;
  onClick?: MouseEventHandler<HTMLAnchorElement>;
}

export function Wordmark({ href, name, label, className, id, priority, onClick }: WordmarkProps) {
  return (
    <Link className={className} href={href} id={id} aria-label={label} onClick={onClick}>
      <span className="wordmark__logo wordmark__logo--on-dark" aria-hidden="true">
        <Image {...LOGO_ON_DARK} alt="" unoptimized priority={priority} />
      </span>
      <span className="wordmark__logo wordmark__logo--on-light" aria-hidden="true">
        <Image {...LOGO_ON_LIGHT} alt="" unoptimized priority={priority} />
      </span>
      <span>{name}</span>
    </Link>
  );
}
