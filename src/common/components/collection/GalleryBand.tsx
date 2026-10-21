// src/common/components/collection/GalleryBand.tsx
/**
 * Every photograph past the ones the head already showed, in stored order, each with its
 * own description.
 *
 * ═══ WHAT IT EXISTS TO FIX ════════════════════════════════════════════════════════
 * `DetailPlates` is a three-box head and a gallery longer than two was simply TRUNCATED —
 * an editor could upload eight photographs, see the save succeed, and find five of them on
 * no page at all. That file's header recorded the limit honestly and named the fix: "a
 * longer gallery needs a second band below the specs with its own geometry, which is a
 * design decision this prompt had no mandate to make." This is that band.
 *
 * ═══ PROMOTED ON ARRIVAL, LIKE `CardPlate` ════════════════════════════════════════
 * Projects, design works and media all render it in the same commit, and studio and contact
 * render it too since prompt 14 gave those two pages galleries. Five consumers in three
 * modules plus two more — it could not live in any one of them, and `collection/` is where
 * this project puts a piece whose BEHAVIOUR is shared. It is deliberately not a `ds/`
 * component: it knows what a record's gallery is, which a design-system primitive must not.
 *
 * ═══ ~~NO LIGHTBOX~~ A LIGHTBOX SINCE PROMPT 16 — STILL NO CAROUSEL ══════════════════
 * Prompt 14 argued against one: "a lightbox is a focus trap, a keyboard protocol and a
 * history entry to get right for the sake of a bigger version of an image the browser can
 * already open." Prompt 16 added it at the request of the person who owns the site, and the
 * argument was answered rather than ignored: the focus trap and the keyboard protocol are
 * `yet-another-react-lightbox`'s, not hand-rolled, and it takes no history entry. What the
 * old paragraph got right still holds — every photograph is still ON THE PAGE, at a size
 * the layout chose, and the band is still a Server Component; each picture is only wrapped
 * in a `LightboxTrigger` that opens it larger, with previous and next across the head
 * plates and this band as one set. There is still no carousel.
 *
 * ═══ EACH PHOTOGRAPH AT ITS OWN SHAPE, IN COLUMNS (prompt 18) ═════════════════════
 * Until prompt 18 the band was a grid of 4:3 frames with every photograph cropped to cover
 * one, so a portrait was a landscape slice. It is now CSS columns (`columns: 2 18rem` in
 * `route.css`): each figure is as tall as its photograph, from the size the service read
 * off the file (`LocaleImage.width` / `height`), rendered with those numbers and no `fill`
 * so the browser reserves the box before the image arrives. ~~A figure whose size could not
 * be read keeps a 4:3 frame and CONTAINS the photograph in it.~~ Since prompt 40 a figure
 * whose size could not be read is rendered the same way at the nominal `UNKNOWN_IMAGE_SIZE`,
 * and becomes its own shape as it loads.
 *
 * COLUMNS FLOW DOWN, THEN ACROSS, AND THAT IS ACCEPTED. The lightbox orders its set by
 * DOCUMENT order (`LightboxGroup`, AGENTS.md 16.2), and in a multi-column box document order
 * runs down the first column before the second — so "next" from the bottom of column one is
 * the top of column two, which is also the order a reader's eye takes through it. A grid
 * that read across would need every figure in a row to share a height, which is the crop
 * this change removes.
 *
 * ═══ `sizes`, DERIVED FROM THE BAND'S REAL COLUMN COUNT ═══════════════════════════
 * The band sits in `.route__main`, which on a `route--solo` detail page is the whole stage:
 * the viewport less `--stage-x` on both sides — 81vw at ≥992px, 84vw below. `columns: 2
 * 18rem` is AT MOST two columns, each at least 18rem, with a 1rem gap:
 *
 *   ≥992px    two columns of (81vw − 1rem) / 2, under 40.5vw           → 41vw
 *   ~~706–991~~ 768–991  two columns once 84vw holds 2 × 18rem + 1rem = 37rem (at 705px),
 *             but ONE below 768px since prompt 40; under 42vw → 42vw
 *   ~~≤705~~ ≤767  one column, the whole 84vw: `route.css` forces one ~~below 700px~~ below
 *             768px since prompt 40, so every phone photograph is the column's width → 84vw
 *
 * Getting it wrong is not cosmetic in either direction: too small serves a soft image on a
 * wide screen, too large hands a phone a desktop-sized download for every photograph in the
 * band.
 *
 * ═══ TEN, THEN "SEE MORE PHOTOS" ══════════════════════════════════════════════════
 * The owner wants the band to feel like a gallery: past `GALLERY_INITIAL_COUNT`
 * photographs, the rest wait behind a button. The figures are still built HERE, on the
 * server, so each one is the same server-rendered `next/image` as before. `GalleryReveal`
 * only decides whether the ones past ten are mounted yet. See its header for why they are
 * not mounted at all rather than hidden. A band of ten or fewer has no button and no
 * client component in its way.
 */
import Image from 'next/image';
import { LightboxTrigger } from '@/common/components/lightbox';
import { UNKNOWN_IMAGE_SIZE, mediaUrl } from '@/common/constants/uploads';
import type { LocaleImage } from '@/common/schemas/image';
import { GalleryReveal } from './GalleryReveal';

const BAND_IMAGE_SIZES = '(max-width: 767px) 84vw, (max-width: 991px) 42vw, 41vw';
/** How many photographs the band shows before "See more photos". */
export const GALLERY_INITIAL_COUNT = 10;

export interface GalleryBandProps {
  /** The photographs this band shows, in stored order. Renders nothing when empty. */
  images: readonly LocaleImage[];
  /**
   * The section heading, already translated by the caller.
   *
   * A `<section>` full of images needs a name for anyone navigating by landmark or by
   * heading, and it cannot be built here: `collection/` components take a `Dictionary` or a
   * translated string, never a locale to translate from.
   */
  heading: string;
  /** The "See more photos" button's text, already translated by the caller. */
  moreLabel: string;
}

export function GalleryBand({ images, heading, moreLabel }: GalleryBandProps) {
  if (images.length === 0) return null;

  // Keyed on the PATH — 16 random bytes per upload, unique within a record and stable across
  // a reorder, which an index is not.
  const figures = images.map(image => {
    const src = mediaUrl(image.path);
    const { width, height } = image;
    return (
      /*
        `--natural` releases the frame's 4:3 and lets the photograph set the height — for
        EVERY figure since prompt 40. ~~An unmeasured one was `fill` + `contain` in a 4:3
        box.~~ An unmeasured one renders at the nominal `UNKNOWN_IMAGE_SIZE`: a 4:3 until the
        file loads, the photograph's own shape after.
      */
      <figure className="gband__f gband__f--natural" key={image.path}>
        <LightboxTrigger src={src} alt={image.alt}>
          <Image
            src={src}
            alt={image.alt}
            width={width ?? UNKNOWN_IMAGE_SIZE.width}
            height={height ?? UNKNOWN_IMAGE_SIZE.height}
            sizes={BAND_IMAGE_SIZES}
            className="gband__photo"
          />
        </LightboxTrigger>
      </figure>
    );
  });

  return (
    /*
      `aria-labelledby` rather than `aria-label`: the heading is on the page anyway, so
      pointing at it keeps one string doing both jobs and cannot drift from what is shown.
    */
    <section className="gband__wrap" aria-labelledby="gallery-band-heading">
      <h2 className="sheet__h" id="gallery-band-heading">
        {heading}
      </h2>
      {figures.length > GALLERY_INITIAL_COUNT ? (
        <GalleryReveal
          initial={figures.slice(0, GALLERY_INITIAL_COUNT)}
          rest={figures.slice(GALLERY_INITIAL_COUNT)}
          initialCount={GALLERY_INITIAL_COUNT}
          moreLabel={moreLabel}
        />
      ) : (
        <div className="gband">{figures}</div>
      )}
    </section>
  );
}
