// src/common/components/variants/lightbox.ts
import { cva } from 'class-variance-authority';
import type { LightboxProps, SlotStyles } from 'yet-another-react-lightbox';

/**
 * The lightbox's look. Two halves, both token-only:
 *
 *  - `lightboxTriggerVariants` — the invisible button laid over a picture. It is `absolute
 *    inset-0` because every frame it sits in (`.detail__plate`, `.gband__f`, `.band__art`,
 *    `.cmap`, `.person__plate`, the dashboard preview) is already a positioned box holding a
 *    `fill` image; the button takes the frame's box and becomes the image's positioned
 *    parent, so nothing about the frame's geometry changes.
 *  - `lightboxStyles` — the overlay, as yet-another-react-lightbox's own custom properties
 *    pointed at this project's tokens. The library reads every colour and its z-index
 *    through `var(--yarl__…, default)`, so setting the variable on its root is the whole
 *    re-skin: no selector fights the library's stylesheet, and no literal enters a
 *    component.
 *
 * `--z-lightbox` sits BELOW `--z-cursor` on purpose. `base.css` hides the native pointer on
 * every element while the custom cursor is live, so an overlay painted over the cursor would
 * leave a fine-pointer visitor with no pointer at all inside it.
 */
export const lightboxTriggerVariants = cva([
  'absolute inset-0 block size-full cursor-zoom-in p-0',
  'outline-none focus-visible:outline-1 focus-visible:-outline-offset-2 focus-visible:outline-a-1',
]);

export const lightboxStyles: SlotStyles = {
  root: {
    '--yarl__portal_zindex': 'var(--z-lightbox)',
    '--yarl__color_backdrop': 'var(--s-0)',
    '--yarl__color_button': 'var(--t-md)',
    '--yarl__color_button_active': 'var(--a-1)',
    '--yarl__color_button_disabled': 'var(--t-xlo)',
    '--yarl__button_filter': 'none',
    '--yarl__slide_icon_loading_color': 'var(--t-lo)',
    '--yarl__slide_icon_error_color': 'var(--danger)',

    // The thumbnail strip: the backdrop's own colour (its vignette fades into it), hairline
    // frames in the rule colour, and the current picture framed in the accent, the same
    // way the language switch marks the current locale.
    '--yarl__thumbnails_container_background_color': 'var(--s-0)',
    '--yarl__thumbnails_thumbnail_background': 'var(--s-1)',
    '--yarl__thumbnails_thumbnail_border_color': 'var(--rule)',
    '--yarl__thumbnails_thumbnail_active_border_color': 'var(--a-1)',
    '--yarl__thumbnails_thumbnail_icon_color': 'var(--t-lo)',
    '--yarl__thumbnails_thumbnail_focus_box_shadow': '0 0 0 1px var(--a-1)',

    // Captions and the counter: text tokens on a scrim of the backdrop, not the library's
    // translucent black, so they read against a white floor plan as well as a photograph.
    '--yarl__slide_captions_container_background':
      'color-mix(in srgb, var(--s-0) 80%, transparent)',
    '--yarl__slide_title_color': 'var(--t-hi)',
    '--yarl__slide_description_color': 'var(--t-md)',
    '--yarl__counter_color': 'var(--t-md)',
    '--yarl__counter_filter': 'none',
    // The counter sits UNDER the toolbar row (8px padding + a 48px button), not in it. The
    // library puts it at the top start corner, and at phone width the eight toolbar buttons
    // fill that whole row: measured at 360 and 390px, the counter lay on top of Zoom in and
    // took its taps, in both directions. One place for every width, so it never collides.
    '--yarl__counter_top': '3.5rem',
  },
};

/** One thumbnail frame, in CSS pixels. `lightbox/slides.ts` sizes its optimizer URL from it. */
export const LIGHTBOX_THUMBNAIL = { width: 96, height: 64 } as const;

/**
 * The strip under the picture. Square corners and a 1px frame like every other plate on the
 * site; `cover` so a tall floor plan and a wide elevation make an even row. No toggle
 * button: the owner wants zoom, fullscreen and close in the toolbar, and nothing else.
 */
export const lightboxThumbnails: NonNullable<LightboxProps['thumbnails']> = {
  position: 'bottom',
  ...LIGHTBOX_THUMBNAIL,
  border: 1,
  borderRadius: 0,
  padding: 0,
  gap: 8,
  imageFit: 'cover',
  showToggle: false,
};
