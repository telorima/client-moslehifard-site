// src/common/components/lightbox/slides.ts
/**
 * What the lightbox is handed for one picture: optimizer URLs, NEVER the original upload.
 *
 * ═══ WHY (the "crash when I slide fast", prompt 16) ═════════════════════════════════
 * The first version gave every slide `mediaUrl(path)`, the file exactly as uploaded. Three
 * of the live uploads are 9449 × 7087: 67 megapixels, about 270 MB each once the browser
 * decodes them. The carousel keeps the current slide and two on each side decoded, so a fast
 * swipe through a gallery asked for over a gigabyte of bitmaps in a second. Desktop Chrome
 * stalls; a phone's browser (iOS Safari first) kills the tab, and the visitor sees the page
 * crash and reload. Nothing in the JavaScript fails, which is why no error was ever logged.
 *
 * So every slide goes through the same `next/image` optimizer as every picture on the page,
 * and at the same widths (`SLIDE_WIDTHS` are all in Next's default `deviceSizes`, so each
 * one is a width the optimizer will actually serve). A 1920 copy of that 9449-pixel plan
 * decodes to ~11 MB, not ~270.
 *
 * ═══ 2048, NOT 3840 (prompt 22, the "freeze" on zoom and fullscreen) ═════════════════
 * The largest copy was 3840. The Zoom plugin asks for the first entry at least as wide as
 * the zoomed photograph × the device pixel ratio, so on a 2× screen the 3840 copy was
 * requested on OPEN, and on any screen at the first zoom. The optimizer makes it on first
 * request from the original: measured on a production build (AGENTS.md, prompt 22), 17 to
 * 20 seconds of server CPU per photograph for the 3840 AVIF, where the 1920 took about 6.
 * And at `maxZoomPixelRatio: 2` it allowed a 7680 px wide zoomed photograph. 2048 is in the
 * default `deviceSizes`; zoom now tops out at 4096 wide (`LightboxGroup`, decision ii), and
 * past 2048 it upscales the copy it has rather than fetching a bigger one.
 *
 * ═══ `srcSet` ONLY WHEN THE SHAPE IS KNOWN ════════════════════════════════════════
 * yet-another-react-lightbox picks a `srcSet` entry for the slide's rendered size, and the
 * Zoom plugin swaps in a larger one as the reader zooms, but only if each entry carries its
 * `width` AND `height`. The shape comes from the picture already on the page: the optimizer
 * keeps the aspect ratio, so the page copy's `naturalWidth / naturalHeight` is the
 * original's ratio. A picture the browser has not loaded yet (a lazy one further down) has
 * no natural size; that slide gets the single 1920 copy, which is still a fraction of the
 * original, and zooms within it.
 */
import { getImageProps } from 'next/image';
import type { SlideImage } from 'yet-another-react-lightbox';
import { LIGHTBOX_THUMBNAIL } from '../variants/lightbox';

/** Widths a slide is offered at. Every one is in Next's default `deviceSizes`. */
const SLIDE_WIDTHS = [640, 1080, 1920, 2048] as const;
/** The single copy used when the picture's shape is not known yet. */
const FALLBACK_WIDTH = 1920;

/**
 * The optimizer URL for `src` at exactly `width` pixels wide.
 *
 * `getImageProps` builds a fixed-width `1x, 2x` `srcSet` (no element, just the URLs `<Image>`
 * would use); the `1x` entry is the requested width when that width is a configured size.
 * No `sizes`: with one, the set becomes responsive and the widths stop being ours.
 */
function optimizedUrl(src: string, width: number): string {
  const { srcSet, src: fallback } = getImageProps({ src, alt: '', width, height: width }).props;
  return srcSet?.split(', ')[0]?.split(' ')[0] ?? fallback;
}

/** The thumbnail frame at 2× for a dense screen. */
function thumbnailUrl(src: string): string {
  return optimizedUrl(src, LIGHTBOX_THUMBNAIL.width * 2);
}

/**
 * The slide for a picture, built when the lightbox OPENS (not when the trigger mounts), so
 * the page copy has had the time it needs to load and report its shape.
 *
 * `alt` is also the image title in the viewer's header (`header-text.ts`): it is the text
 * the dashboard asks for under each upload.
 */
export function buildSlide(src: string, alt: string, trigger: HTMLElement): SlideImage {
  const img = trigger.querySelector('img');
  const ratio = img && img.naturalWidth > 0 ? img.naturalWidth / img.naturalHeight : null;
  const base = {
    alt,
    thumbnail: thumbnailUrl(src),
  };

  if (ratio === null) return { ...base, src: optimizedUrl(src, FALLBACK_WIDTH) };

  const srcSet = SLIDE_WIDTHS.map(width => ({
    src: optimizedUrl(src, width),
    width,
    height: Math.round(width / ratio),
  }));
  const largest = srcSet[srcSet.length - 1]!;
  return {
    ...base,
    src: optimizedUrl(src, FALLBACK_WIDTH),
    srcSet,
    width: largest.width,
    height: largest.height,
  };
}
