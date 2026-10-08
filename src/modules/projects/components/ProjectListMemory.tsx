// src/modules/projects/components/ProjectListMemory.tsx
'use client';
/**
 * Two things the projects list remembers for the project pages it opens (prompt 32). It
 * renders nothing.
 *
 * ═══ THE CARD CLICK ═══════════════════════════════════════════════════════════════
 * At the width where a project page is the image viewer, a card click is noted for this tab
 * (`markFromList`), so closing the viewer goes BACK here rather than replacing the page with
 * a fresh list; see `lib/viewer-entry.ts`. One delegated `click` listener on the grid, not
 * one per card. Only a plain left click counts: a middle or modified click opens another
 * tab, which has no list behind it, and setting the flag here would leave it for the next
 * project this tab opens from somewhere else.
 *
 * ═══ THE SCROLL ═══════════════════════════════════════════════════════════════════
 * Under Cache Components a list that is left is hidden by React Activity (`display: none`),
 * and coming back is meant to find it as it was. Measured on this route, at every width:
 * the FIRST return keeps the scroll, a second round trip to a project and back comes back
 * at the top. So the scroll host's position is saved when Activity hides the list (a layout
 * effect's cleanup runs before the `display: none`, while the position is still there) and
 * put back when it is shown again. The host is `.route__main` above 900px and `.route`
 * below it (prompt 15); both are saved, and the one that does not scroll holds 0.
 */
import { useEffect, useLayoutEffect, useRef } from 'react';
import { LIGHTBOX_SIDE_QUERY } from '@/common/components/lightbox';
import { markFromList } from '../lib/viewer-entry';

const SCROLL_HOSTS = ['.route__main', '.route'] as const;

export function ProjectListMemory({ gridId }: { gridId: string }) {
  const scroll = useRef<number[] | null>(null);

  useLayoutEffect(() => {
    const grid = document.getElementById(gridId);
    if (!grid) return;
    const hosts = SCROLL_HOSTS.map(selector => grid.closest<HTMLElement>(selector));
    const saved = scroll.current;
    if (saved) hosts.forEach((host, i) => host && (host.scrollTop = saved[i] ?? 0));
    return () => {
      scroll.current = hosts.map(host => host?.scrollTop ?? 0);
    };
  }, [gridId]);

  useEffect(() => {
    const grid = document.getElementById(gridId);
    if (!grid) return;

    const onClick = (event: MouseEvent) => {
      if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey)
        return;
      if (!(event.target instanceof Element) || !event.target.closest('a.card')) return;
      if (!window.matchMedia(LIGHTBOX_SIDE_QUERY).matches) return;
      markFromList();
    };
    grid.addEventListener('click', onClick);
    return () => grid.removeEventListener('click', onClick);
  }, [gridId]);

  return null;
}
