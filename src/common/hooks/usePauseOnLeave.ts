// src/common/hooks/usePauseOnLeave.ts
import { useLayoutEffect, type RefObject } from 'react';

/**
 * Pause a `<video>` (or `<audio>`) when its page is LEFT, and leave fullscreen if it holds it
 * (prompt 33).
 *
 * ═══ WHY A PAGE THAT IS LEFT KEEPS PLAYING ════════════════════════════════════════
 * With Cache Components, a page navigated away from is not unmounted: Next.js HIDES it with
 * React's `<Activity>` (`display: none`) so Back can show it again with its state
 * (`node_modules/next/dist/docs/01-app/02-guides/preserving-ui-state.md`). Its DOM stays in
 * the document, and a hidden media element is still a playing one — the lecture went on
 * being heard on the next page.
 *
 * Activity runs every effect's CLEANUP when it hides a subtree, layout effects included, and
 * React runs the same cleanup on a real unmount. So one layout effect covers both: its
 * cleanup pauses. Layout rather than passive, so the pause happens in the same commit that
 * hides the page, not a frame later. Nothing plays again when the page is shown: the effect
 * only re-attaches, it never calls `play()`.
 *
 * `fullscreenBox` is the element whose subtree a fullscreen player may own (media-chrome
 * puts its own controller in fullscreen, not the `<video>`); without it the media element
 * itself is checked. A fullscreen element hidden by `display: none` would leave the visitor
 * looking at nothing, so it is exited.
 *
 * The node is captured when the effect runs: by the time an unmount's cleanup runs the ref
 * may already be detached.
 */
export function usePauseOnLeave(
  media: RefObject<HTMLMediaElement | null>,
  fullscreenBox?: RefObject<HTMLElement | null>,
): void {
  useLayoutEffect(() => {
    const element = media.current;
    const box = fullscreenBox?.current ?? element;
    return () => {
      element?.pause();
      const fullscreen = typeof document === 'undefined' ? null : document.fullscreenElement;
      if (fullscreen && box?.contains(fullscreen)) {
        document.exitFullscreen().catch(() => undefined);
      }
    };
  }, [media, fullscreenBox]);
}
