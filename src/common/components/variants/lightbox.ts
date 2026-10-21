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
 *    component. Since prompt 22 it also holds the HEADER ROW's structure, in the library's
 *    own style slots (below): they are applied inline by the library on every surface,
 *    and the dashboard does not load `route.css`.
 *  - `lightboxHeaderVariants` — the header row's own element (`LightboxHeader`).
 *
 * `--z-lightbox` sits BELOW `--z-cursor` on purpose. `base.css` hides the native pointer on
 * every element while the custom cursor is live, so an overlay painted over the cursor would
 * leave a fine-pointer visitor with no pointer at all inside it. Since prompt 22 the viewer
 * also SUSPENDS the custom cursor while it is open and hands back the native pointer
 * (`LightboxGroup`): in fullscreen only the viewer's own element is painted, and no z-index
 * brings `#cursor` into it.
 */
export const lightboxTriggerVariants = cva([
  'absolute inset-0 block size-full cursor-zoom-in p-0',
  'outline-none focus-visible:outline-1 focus-visible:-outline-offset-2 focus-visible:outline-a-1',
]);

/**
 * THE HEADER ROW (prompt 22): the viewer's own custom properties, read by the style slots
 * below, the header's classes and `route.css`. A separate object because the library's
 * style type admits only `--yarl__…` names; spread into the root below, they reach the
 * same element.
 */
const viewerVars: Record<`--lbx-${string}`, string> = {
  // The band above the photograph that holds the counter, the titles and the toolbar.
  // `route.css` reserves it as the container's block-start padding, so the library contains
  // every slide below it. Its height fits the toolbar: 8px of toolbar padding either side of
  // a 48px button (a 32px icon in 8px of padding), 64px.
  //
  // PROMPT 38: ON THE SITE THE BAND IS THE PAGE'S HEAD (`--head-h`). This value is INLINE on
  // the root, which no class rule can override — so it reads `--lbx-head-site` first, a
  // property no inline style sets, which `route.css` (loaded by the site's layout and not by
  // the dashboard's) gives the site's viewer. The dashboard leaves it unset and keeps 64px.
  '--lbx-head': 'var(--lbx-head-site, var(--sp-8))',
  // The toolbar's width, which the header's text stops short of: `--lbx-tool-count` buttons
  // and the toolbar's own padding, from the library's own sizes. ~~Four (zoom in, zoom out,
  // fullscreen, close).~~ TWO SINCE PROMPT 33: fullscreen and close, the zoom buttons being
  // gone. At ≥80rem with a sidebar the close button is hidden too, and `route.css` sets the
  // count to one there. The count is its own property, not a second `--lbx-tools`: this one
  // is inline on the root, which no class rule can override, while the count is not set
  // inline and is read when `--lbx-tools` is computed on the same element. Where the browser
  // has no Fullscreen API its button hides itself and the text has one button's width spare.
  '--lbx-tools':
    'calc(var(--lbx-tool-count, 2) * (var(--yarl__icon_size, 32px) + 2 * var(--yarl__button_padding, 8px)) + 2 * var(--yarl__toolbar_padding, 8px))',
};

export const lightboxStyles: SlotStyles = {
  root: {
    ...viewerVars,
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
  },

  /*
    THE HEADER ROW (prompt 22, the owner's item 10): nothing drawn over the photograph. A band
    of its own at the top, "2 of 13 - Sarv Residence - design 3" at the inline start and the
    toolbar at the inline end, and the photograph's area below it, on every viewer.

    The library's style SLOTS, not class rules: it applies them inline, on the site and in
    the dashboard alike, and the dashboard does not load `route.css`. Inline also means no
    stylesheet order or specificity can undo them.
  */

  // THE ROW IS RESERVED, NOT OVERLAID. The library measures its container's CONTENT box
  // (client size less the paddings) and contains every slide in it, so a photograph starts
  // below the row and is re-measured on resize, exactly as the sidebar's
  // `padding-inline-start` narrows it at ≥80rem (`route.css`).
  container: { paddingBlockStart: 'var(--lbx-head)' },

  // NOTHING PAINTS INTO THE ROW AT ANY ZOOM. The container clips at its PADDING box, which
  // includes the row; the zoomed photograph is a scaled wrapper INSIDE its slide, and the
  // slide ends at the row's lower edge. So each slide clips its own content: `clip`, not
  // `hidden`, so it is not a scroll container focus could scroll. (The library's stylesheet
  // says `hidden`; this pins it where no upgrade of that stylesheet reaches.) Second
  // guarantee: the header is opaque and later in the container than the carousel.
  slide: { overflow: 'clip' },

  // THE TOOLBAR, MOVED INTO THE ROW (decision i): the library's own buttons, icons, labels,
  // disabled states and keys; only the box changes. It already sits at the top inline-end
  // corner; here it takes the row's full height with the buttons centred in it.
  toolbar: { blockSize: 'var(--lbx-head)', alignItems: 'center', paddingBlock: 0 },

  // Previous and next are at `top: 50%` of the container's padding box, the whole viewer.
  // The photograph's area is that box less the row, so its middle is half a row lower —
  // and, since prompt 38, half the bottom band (`--lbx-foot`, the container's block-end
  // padding) higher. The site's viewer sets `--lbx-foot` (`route.css`); the dashboard's has
  // none, so it falls back to 0 and the buttons sit exactly where they did.
  navigationPrev: { insetBlockStart: 'calc(50% + var(--lbx-head) / 2 - var(--lbx-foot, 0px) / 2)' },
  navigationNext: { insetBlockStart: 'calc(50% + var(--lbx-head) / 2 - var(--lbx-foot, 0px) / 2)' },
};

/**
 * The header row's element (`LightboxHeader`), in the row the container's padding reserves.
 * OPAQUE in the backdrop's colour, and later in the container than the toolbar, so it would
 * paint over the buttons: it stops at `--lbx-tools`, the toolbar's width. Utilities rather
 * than `route.css`, because the dashboard's viewer has the row too. At ≥80rem with a sidebar,
 * `route.css` moves its start past the sidebar (an unlayered rule, which beats `start-0`).
 */
export const lightboxHeaderVariants = cva([
  'lbx-head absolute start-0 end-[var(--lbx-tools)] top-0 flex h-[var(--lbx-head)] items-center',
  'bg-s-0 px-4',
]);

/** Its text: one line, cut with an ellipsis; the whole line is the element's `title`. */
export const lightboxHeaderTextVariants = cva('min-w-0 truncate text-fs-sm leading-snug text-t-md');

/** One thumbnail frame, in CSS pixels. `lightbox/slides.ts` sizes its optimizer URL from it. */
export const LIGHTBOX_THUMBNAIL = { width: 96, height: 64 } as const;

/**
 * The strip under the picture. Square corners and a 1px frame like every other plate on the
 * site; `cover` so a tall floor plan and a wide elevation make an even row. No toggle
 * button: the owner wants ~~zoom,~~ fullscreen and close in the toolbar, and nothing else
 * (the zoom buttons went in prompt 33; zooming did not).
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
