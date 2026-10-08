// src/modules/projects/components/ProjectViewerEntry.tsx
'use client';
/**
 * From 80rem a project page is never seen: this opens the image viewer on the project's
 * first photograph as the page mounts, with the title, facts and description in the
 * viewer's sidebar (`LightboxAside`, registered by the same page), and closing the viewer
 * LEAVES the page (prompt 32). Below 80rem it does nothing and the page is a page.
 *
 * ═══ WHY THE CARD STILL NAVIGATES TO THE PAGE ═════════════════════════════════════
 * The sidebar is fed by the project page itself — its `LightboxAside` and its photographs'
 * triggers — and the list has none of that (`ProjectSummary` carries no fact rows). So a
 * card keeps linking to `/projects/<slug>`, and this leaf turns that page into the viewer.
 * The URL is a real, shareable project URL, browser Back leaves the viewer, and no project
 * data is copied onto the list. The page itself is hidden at that width by
 * `.detail--project[data-viewer-entry]` in `route.css`, under `(scripting: enabled)`, so it
 * never flashes before the viewer covers it and still shows with JavaScript off.
 *
 * ═══ LEAVING ══════════════════════════════════════════════════════════════════════
 * Opened from a card in this tab (`consumeFromList`), closing goes BACK, so the list's
 * filters and scroll return as they were. Otherwise there is no list behind the page and
 * closing REPLACES it with `listHref`. The answer is kept in a ref, which Activity preserves
 * with the page: Back to the list and Forward again still knows the list is behind it.
 *
 * ═══ ACTIVITY ═════════════════════════════════════════════════════════════════════
 * Under Cache Components a page that is left is HIDDEN (React Activity), not unmounted, and
 * its effects are cleaned up and re-run when it is shown again. So:
 *  - hidden (browser Back while the viewer is open): the cleanup is `openFirst`'s cancel,
 *    which closes the viewer WITHOUT the leave — Back already left;
 *  - shown again (Forward, or the same card clicked again): the effect runs again and opens
 *    one viewer, because at this width the page under it is hidden and there is nothing
 *    else to show. Back from the list never reaches it: closing went back (the page is
 *    ahead of the list) or replaced it (the page is gone from history).
 * A layout effect, as `preserving-ui-state.md` advises, so the cleanup runs before the page
 * is hidden rather than after a frame of it.
 *
 * It decides the width ONCE, at mount or reveal: a resize afterwards opens nothing (a known
 * limit, recorded in AGENTS.md). Rendered only for a project with a photograph — with none
 * there is no slide to open, and the page is shown at every width.
 */
import { useRouter } from 'next/navigation';
import { useLayoutEffect, useRef } from 'react';
import { LIGHTBOX_SIDE_QUERY, useLightboxGroup } from '@/common/components/lightbox';
import { consumeFromList } from '../lib/viewer-entry';

export interface ProjectViewerEntryProps {
  /** `/<locale>/projects`, already localized by the page: where closing goes from a direct link. */
  listHref: string;
}

export function ProjectViewerEntry({ listHref }: ProjectViewerEntryProps) {
  const group = useLightboxGroup();
  const router = useRouter();
  const fromList = useRef(false);

  useLayoutEffect(() => {
    // Read on every mount and reveal, so a card clicked again re-arms it; never reset to
    // false here, so Forward after Back still knows the list is behind the page.
    if (consumeFromList()) fromList.current = true;
    if (!group || !window.matchMedia(LIGHTBOX_SIDE_QUERY).matches) return;

    const leave = () => {
      if (fromList.current) router.back();
      else router.replace(listHref);
    };
    return group.openFirst({ onClose: leave });
  }, [group, router, listHref]);

  return null;
}
