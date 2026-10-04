// src/modules/dashboard/components/DashboardNav.tsx
/**
 * The area list in the dashboard's rail — the one part of the shell that has to follow the
 * URL, so it is the one client leaf in it (prompt 34).
 *
 * ─── WHY THE LAYOUT COULD NOT DO THIS ─────────────────────────────────────────────
 * `DashboardShell` is rendered by the `(shell)` layout, and a layout is NOT re-rendered on
 * a client-side navigation between its children (`preserving-ui-state.md`). It read the
 * path once, from the `x-current-path` request header, on the first document load — so the
 * highlight stayed on whichever area that load happened to be in, through every sidebar
 * click, in-screen link and Back/Forward after it. `usePathname()` is the router's own
 * current path and updates on every navigation, with no reload.
 *
 * The labels arrive ALREADY TRANSLATED as props. This leaf reads no catalog, so the `tr()`
 * calls (and `fa-coverage`'s scan of them) stay on the server, and no Persian string joins
 * the client bundle. The markup and classes are exactly what the server-rendered list had.
 */
'use client';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { currentArea } from '../lib/areas';

export interface DashboardNavItem {
  segment: string;
  /** Already translated into the interface language. */
  label: string;
  table: string;
  available: boolean;
  href: string;
}

export interface DashboardNavProps {
  items: readonly DashboardNavItem[];
  /** The tooltip on an area that is not built yet. */
  unavailableTitle: string;
  /** The marker beside it. */
  unavailableMarker: string;
}

export function DashboardNav({ items, unavailableTitle, unavailableMarker }: DashboardNavProps) {
  // The overview (`/dashboard`) is in no area, so nothing is highlighted there.
  const active = currentArea(usePathname());

  return (
    <ul className="flex flex-col gap-px">
      {items.map(item => (
        <li key={item.segment}>
          {item.available ? (
            <Link
              href={item.href}
              // `aria-current="page"` is the machine-readable half of the highlight.
              // Colour alone tells a screen reader nothing about where it is.
              aria-current={active?.segment === item.segment ? 'page' : undefined}
              className="flex items-baseline justify-between gap-3 border-s-2 border-transparent px-3 py-2.5 text-fs-sm tracking-tight-kavan text-t-md uppercase transition-colors duration-[var(--d-xs)] ease-out-kavan hover:bg-s-2 hover:text-a-1 aria-[current=page]:border-a-1 aria-[current=page]:bg-s-3 aria-[current=page]:text-a-1"
            >
              {item.label}
              <span className="font-mono text-fs-xs tracking-flat-kavan text-t-xlo lowercase">
                {item.table}
              </span>
            </Link>
          ) : (
            /*
              Inert text, not a link. A disabled entry must not be focusable and must not
              navigate — a `<Link>` with `pointer-events: none` is still in the tab order
              and still reachable by a screen reader as a link that goes nowhere.
              `aria-disabled` on a non-interactive element would be a lie of a different
              kind, so the state is carried by the visible "soon" marker instead.
            */
            <p
              className="flex items-baseline justify-between gap-3 px-3 py-2.5 text-fs-sm tracking-tight-kavan text-t-xlo uppercase"
              title={unavailableTitle}
            >
              {item.label}
              <span className="text-fs-xs tracking-flat-kavan lowercase">{unavailableMarker}</span>
            </p>
          )}
        </li>
      ))}
    </ul>
  );
}
