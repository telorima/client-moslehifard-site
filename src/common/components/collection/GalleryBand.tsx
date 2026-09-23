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
 * ═══ `sizes`, DERIVED FROM THE BAND'S REAL COLUMN COUNT ═══════════════════════════
 * `.gband` in `route.css` is `repeat(auto-fill, minmax(18rem, 1fr))`, collapsing to a
 * single column below 700px. The band sits in `.route__main`, which on a `route--solo`
 * detail page is the full stage width — about 92vw.
 *
 * The arithmetic, the same way `CardPlate` does it: with `auto-fill` and a 18rem minimum a
 * column can never reach TWICE its minimum, because at that width the grid fits another
 * column instead. So above 700px a cell is at most just under 36rem, and 36rem is the
 * number. Below 700px there is one column and a cell is the content width, 92vw.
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
import { mediaUrl } from '@/common/constants/uploads';
import type { LocaleImage } from '@/common/schemas/image';
import { GalleryReveal } from './GalleryReveal';

const BAND_IMAGE_SIZES = '(max-width: 700px) 92vw, 36rem';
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
  const figures = images.map(image => (
    <figure className="gband__f" key={image.path}>
      <LightboxTrigger src={mediaUrl(image.path)} alt={image.alt}>
        <Image
          src={mediaUrl(image.path)}
          alt={image.alt}
          fill
          sizes={BAND_IMAGE_SIZES}
          className="gband__photo"
        />
      </LightboxTrigger>
    </figure>
  ));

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
