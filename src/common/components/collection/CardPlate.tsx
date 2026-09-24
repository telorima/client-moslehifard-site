// src/common/components/collection/CardPlate.tsx
/**
 * The picture on a card: the record's uploaded photograph, or the shipped placeholder.
 *
 * PROMOTED HERE ON ARRIVAL, not after the second consumer, because all three grids —
 * projects, design and media — needed it in the same commit and the rule is a property of
 * the whole site rather than of one section. Same line `CardReveal` and `DetailPlates` sit
 * on: the BEHAVIOUR is shared, so the component is.
 *
 * ═══ ~~THE FALLBACK IS THE FEATURE~~ ~~REVERSED IN PROMPT 14~~ ════════════════════
 * ═══ THE FALLBACK IS BACK IN PROMPT 15 — AS A BITMAP, NOT AS ART ══════════════════
 * This header has argued both sides. The original argument is kept verbatim because it is
 * the one that won again:
 *
 *   "76 projects, 9 design works and 14 media entries have no photograph today and most of
 *   them never will. `image === null` is therefore the NORMAL case, not a gap: it renders
 *   the drawing seeded from the record's slug, which is what those pages have shown since
 *   the site was static. What must never happen is an empty box — a grid where a third of
 *   the cards are grey rectangles reads as broken, and the generated art exists precisely
 *   so that a page with no photography still looks finished."
 *
 * Prompt 14 overturned it and the site became exactly what that paragraph predicted:
 * 77 project cards, 2 photographs, 75 empty frames. Prompt 15 restores a picture to the
 * empty slot — and BE PRECISE ABOUT WHAT DID AND DID NOT COME BACK:
 *
 *  - What came back: a fallback PICTURE. One shipped bitmap, `PLACEHOLDER_IMAGE_PATH`,
 *    the same file in every empty slot on the site.
 *  - What did NOT: the per-record generated DRAWINGS. `drawingSet`, `kindFor` and the seed
 *    arithmetic are still uncalled for records; `common/lib/art/` still has exactly the two
 *    callers prompt 14 left it (the five index columns and the studio's team portraits).
 *
 * The difference is the whole point rather than an implementation detail. A drawing derived
 * from the record asserts that the studio chose a picture for this building; one shipped
 * bitmap repeated across the grid says "not uploaded yet", which is what is true.
 *
 * ═══ THE FRAME STAYS, AND NOW IT ALWAYS HAS SOMETHING IN IT ═══════════════════════
 * `.card__frame` keeps its hairline border and its `--s-1` ground in every branch, so a
 * card is a card whatever is in it. It also keeps its `clip-path`, so `CardReveal`'s wipe
 * still plays over it: the reveal is a property of the frame, not of what is inside, which
 * is why the frame element is the same element in every branch and only its child and one
 * modifier class differ. A tall portrait frame wipes open exactly as a landscape one does.
 *
 * ═══ ~~WHY `fill` AND NOT `width` / `height`~~ THE FRAME FOLLOWS THE PHOTOGRAPH (prompt 18) ═
 * Until prompt 18 `.card__frame` was a fixed 4:3 box and a photograph was `fill` +
 * `object-fit: cover` inside it, cropped to fit — so a portrait photograph was shown as a
 * landscape slice of itself. That is reversed for a landscape or square cover. Four
 * branches now:
 *
 *  - A LANDSCAPE OR SQUARE photograph whose size the service READ from the file
 *    (`LocaleImage.width` / `height`, see `common/services/image-sizes.ts`) renders with
 *    those numbers and no `fill`, at `width: 100%; height: auto` in a `.card__frame--natural`
 *    whose own ratio is released. The attributes are what the browser reserves the box
 *    from before a byte arrives, so nothing shifts on load.
 *  - A PORTRAIT photograph (`height > width`) is CROPPED INSTEAD, at the owner's request
 *    (prompt 20): the fixed 4:3 `.card__frame`, `fill`, `object-fit: cover`
 *    (`.card__frame--crop`, `route.css`) — the same fixed frame the size-unknown branch
 *    below uses, but cropped rather than pillarboxed. This is the ONE reversal in this
 *    file of prompt 18's own reversal, and it is deliberately narrow: the detail pages
 *    (`DetailPlates`) and the gallery band (`GalleryBand`) still show a portrait as a
 *    portrait — only the grid card's frame, which pargar fixes at 4:3, crops it.
 *  - A photograph whose size is NOT known (the file could not be read: a dev copy of the
 *    database without its upload volume, CI's fixture) keeps the old 4:3 frame, `fill`, but
 *    `contain` instead of `cover` — so a portrait still shows as a portrait, pillarboxed on
 *    the `--s-1` ground, rather than being cropped. (This is a DIFFERENT reason for a 4:3
 *    frame than the portrait branch above, and the two use different modifiers precisely so
 *    `route.css` can tell them apart: `contain` here, because nothing says this photograph
 *    IS a portrait; `cover` there, because the read size says it definitely is.)
 *  - The placeholder has a known size — it is a file in the repository — and renders like
 *    any photograph of 1080 × 675 would (`PLACEHOLDER_IMAGE_SIZE`), which is landscape and
 *    so takes the `--natural` branch.
 *
 * ═══ AND `content-visibility: auto` STILL WORKS ════════════════════════════════════
 * `ProjectCard`'s header explains what `panel.css` buys: an offscreen card skips layout and
 * paint entirely, which is what makes 76 cards cost roughly what the dozen on screen cost.
 * Its placeholder height is `contain-intrinsic-size`, re-measured in `route.css` for this
 * card; `auto` keeps a card's real size once it has rendered, so a portrait card that has
 * been on screen is remembered as tall.
 */
import Image from 'next/image';
import {
  PLACEHOLDER_IMAGE_PATH,
  PLACEHOLDER_IMAGE_SIZE,
  mediaUrl,
} from '@/common/constants/uploads';
import type { LocaleImage } from '@/common/schemas/image';

/**
 * DERIVED FROM THE GRID, NOT GUESSED — and re-derived in prompt 18, when the grid became
 * pargar's two cards a row with the picture on one half of each card.
 *
 * The frame is HALF A CARD: `.card` is `minmax(0, 1fr) minmax(0, 1fr)` with a 1.5rem gap
 * (`--card-split`), so a frame is (card − 1.5rem) / 2. A card is half the content column
 * less half the 2vw between two cards (`--grid-gap-x`). The content column is the viewport
 * less the stage gutter on both sides (`--stage-x`: 9.5vw at ≥992px, 8vw below), less the
 * rail (`route.css`: `minmax(15rem, 21vw)`, which grows to 21vw when there is room) and
 * the 2rem route gap — until 900px, where the rail stacks and the content is the whole
 * 84vw. Band by band, rounding UP (too small is a soft photograph, too large only wastes
 * bytes):
 *
 *   ≥1143px   content 81vw − 21vw − 2rem = 60vw − 2rem; card 29vw − 1rem;
 *             frame 14.5vw − 1.25rem                                     → 15vw
 *   992–1142  the rail sits at its 15rem floor: content 81vw − 17rem; card 39.5vw − 8.5rem;
 *             frame 19.75vw − 5rem, at most 146px = 12.8vw at 1142px    → 15vw covers it
 *   901–991   content 84vw − 17rem; frame 20.5vw − 5rem, at most 12.4vw  → 13vw
 *   768–900   the rail stacks: content 84vw; card 41vw; frame 20.5vw − 0.75rem → 21vw
 *   <768      one card a row: card 84vw; frame 42vw − 0.75rem               → 42vw
 *
 * Getting it wrong is not cosmetic: too small serves a blurry image on a wide screen, and
 * too large hands every card in a 76-card grid a variant several times its frame's size.
 */
const CARD_IMAGE_SIZES =
  '(max-width: 767px) 42vw, (max-width: 900px) 21vw, (max-width: 991px) 13vw, 15vw';

export interface CardPlateProps {
  /** The record's photograph for this locale, or `null` — see `common/schemas/image.ts`. */
  image: LocaleImage | null;
}

export function CardPlate({ image }: CardPlateProps) {
  if (!image) {
    return (
      /*
        THE SAME FRAME, holding a picture. Deliberately not `null` and deliberately not an
        empty `<span>`: an empty slot shows the shipped placeholder, at its own known size.
      */
      <span className="card__frame card__frame--natural">
        <Image
          src={PLACEHOLDER_IMAGE_PATH}
          /*
            DECORATIVE, so the alt text is empty — see `PLACEHOLDER_IMAGE_PATH`. It
            describes no record, and "placeholder" announced 76 times down a projects grid
            is noise a screen reader user has to listen through. This is NOT a weakening of
            the contract below: that rule is about a REAL photograph, and this branch is
            the one where there is none.
          */
          alt=""
          width={PLACEHOLDER_IMAGE_SIZE.width}
          height={PLACEHOLDER_IMAGE_SIZE.height}
          sizes={CARD_IMAGE_SIZES}
          className="card__photo"
        />
      </span>
    );
  }

  const src = mediaUrl(image.path);

  if (image.width === null || image.height === null) {
    return (
      // Size unknown: the fixed 4:3 frame, the photograph CONTAINED in it (`route.css`).
      <span className="card__frame">
        <Image src={src} alt={image.alt} fill sizes={CARD_IMAGE_SIZES} className="card__photo" />
      </span>
    );
  }

  if (image.height > image.width) {
    return (
      // A known PORTRAIT: cropped to the fixed 4:3 frame, not shown tall (prompt 20). See
      // the header for why this is the one place prompt 18's reversal is itself reversed.
      <span className="card__frame card__frame--crop">
        <Image src={src} alt={image.alt} fill sizes={CARD_IMAGE_SIZES} className="card__photo" />
      </span>
    );
  }

  return (
    <span className="card__frame card__frame--natural">
      <Image
        src={src}
        /**
         * The record's own sentence, in the rendered locale. It is never empty — a path
         * with no alt text for this locale is treated as "no image" upstream and this
         * component receives `null` instead, so there is no path through here that emits an
         * undescribed photograph.
         */
        alt={image.alt}
        width={image.width}
        height={image.height}
        sizes={CARD_IMAGE_SIZES}
        // `width: 100%; height: auto` and the frame's hover scale live in
        // `common/styles/route.css`.
        className="card__photo"
      />
    </span>
  );
}
