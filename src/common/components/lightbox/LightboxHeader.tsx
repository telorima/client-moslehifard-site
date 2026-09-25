// src/common/components/lightbox/LightboxHeader.tsx
'use client';
/**
 * The viewer's header row (prompt 22, the owner's item 10): its own band above the
 * photograph, with "2 of 13 - Sarv Residence - design 3" at the inline start and the
 * library's toolbar (zoom in, zoom out, fullscreen, close) at the inline end.
 *
 * ═══ A BAND, NOT AN OVERLAY ═══════════════════════════════════════════════════════
 * The band is RESERVED, not drawn over the photograph: the container has
 * `padding-block-start: var(--lbx-head)`, and the library measures its container's content
 * box, so every slide is contained in the area below the band and re-measured on resize.
 * This element and the toolbar sit in that padding. It is opaque (the backdrop's own
 * colour) and later in the container than the carousel, so it paints above anything that
 * reached the band; and each slide clips its own zoomed content, so nothing does. All of
 * it is in `variants/lightbox.ts`, the library's style slots and this element's classes,
 * so the dashboard's viewer, which does not load `route.css`, has the same row.
 *
 * ═══ WHY THE LIBRARY'S TOOLBAR, NOT BUTTONS OF ITS OWN (decision i) ════════════════
 * The toolbar's buttons carry the zoom's disabled states at the minimum and maximum, their
 * icons, their translated labels, the fullscreen button hiding itself where the browser
 * has no Fullscreen API, and the plugins' keyboard handling. So the toolbar stays the
 * library's, moved into this band by its style slot; this element only holds the text and
 * stops short of the toolbar (`--lbx-tools`).
 *
 * ═══ WHERE IT RENDERS ═════════════════════════════════════════════════════════════
 * Through `render.controls`, with `LightboxSide`, so it is inside the dialog and reads the
 * carousel's live index from the library's own state. The record title and the words come
 * from the group's context, so `render.controls` stays a module constant.
 *
 * Pointer down is stopped here, as on the sidebar: a drag that starts on the text is not a
 * swipe of the photograph.
 */
import { use, type PointerEvent } from 'react';
import { useLightboxState } from 'yet-another-react-lightbox';
import { lightboxHeaderTextVariants, lightboxHeaderVariants } from '../variants/lightbox';
import { headerText } from './header-text';
import { LightboxSideContext } from './side-context';

function stopPropagation(event: PointerEvent) {
  event.stopPropagation();
}

export function LightboxHeader() {
  const side = use(LightboxSideContext);
  const { currentIndex, slides } = useLightboxState();
  const text = headerText({
    index: currentIndex,
    total: slides.length,
    of: side?.labels.of ?? 'of',
    locale: side?.locale,
    recordTitle: side?.aside?.title,
    alt: slides[currentIndex]?.alt,
  });

  return (
    <div className={lightboxHeaderVariants()} onPointerDown={stopPropagation}>
      {text && (
        <p className={lightboxHeaderTextVariants({ className: 'lbx-head__text' })} title={text}>
          {text}
        </p>
      )}
    </div>
  );
}
