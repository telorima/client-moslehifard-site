// src/common/components/lightbox/LightboxSide.tsx
'use client';
/**
 * The viewer's sidebar at ≥1280px: the record's title, facts and description at the
 * inline start, the photograph contained in the rest (prompt 19, pargar's detail layout).
 *
 * ═══ WHERE IT RENDERS ═════════════════════════════════════════════════════════════
 * Through the library's `render.controls`, which renders arbitrary children inside its
 * portal, in the carousel's container. So it is inside the dialog: in its focus handling,
 * its Escape, its fade, and it closes with it. The carousel is narrowed by
 * `padding-inline-start` on `.yarl__container` (`route.css`); the library measures its
 * container's content box, so every slide is contained in what is left, exactly as
 * pargar's stage is. Below 80rem this is `display: none` and the padding is 0: a CSS media
 * query, not `matchMedia`, so there is no hydration mismatch and nothing flashes on open.
 *
 * ═══ WHAT IT MUST NOT PASS TO THE CAROUSEL ═════════════════════════════════════════
 * The container listens for pointer, wheel and key events (its "sensors") to swipe, zoom
 * and navigate. Two of those must not fire from the sidebar:
 *  - POINTER DOWN is stopped here (a React handler, like the sensors), or selecting a line
 *    of the description would drag the carousel to the next photograph.
 *  - WHEEL is stopped NATIVELY, on this element. With `scrollToZoom` the container's own
 *    native listener calls `preventDefault()` on every vertical wheel, so the sidebar could
 *    never scroll; and the Zoom plugin would zoom the photograph under a wheel over the
 *    text. A native listener here runs first and ends the event's trip at the sidebar.
 * KEYS ARE NOT STOPPED: Escape closes and the arrow keys step through the set from inside
 * the sidebar too, as they do from the toolbar.
 */
import { use, useCallback, type PointerEvent } from 'react';
import { LightboxSideContext } from './side-context';

function stopPropagation(event: Event | PointerEvent) {
  event.stopPropagation();
}

export function LightboxSide() {
  const { aside } = use(LightboxSideContext);

  const holdWheel = useCallback((node: HTMLDivElement | null) => {
    if (!node) return;
    node.addEventListener('wheel', stopPropagation, { passive: true });
    return () => node.removeEventListener('wheel', stopPropagation);
  }, []);

  if (!aside) return null;

  return (
    <div ref={holdWheel} className="lbx-side" onPointerDown={stopPropagation}>
      <section className="lbx-aside" aria-label={aside.title}>
        {aside.content}
      </section>
    </div>
  );
}
