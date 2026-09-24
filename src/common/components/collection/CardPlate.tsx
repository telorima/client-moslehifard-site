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
 * `.card__frame` keeps its aspect ratio, its hairline border and its `--s-1` ground in both
 * branches, so the grid's rhythm is unchanged — nothing reflows when a photograph arrives
 * or leaves, because a placeholder card and a photographed card are identical to the
 * layout: same element, same `fill`, same `sizes`, same `card__photo` class.
 *
 * It also keeps its `clip-path`, so `CardReveal`'s wipe still plays over it: the reveal is
 * a property of the frame, not of what is inside, which is why the frame element is
 * untouched here and only its child differs.
 *
 * ═══ WHY `fill` AND NOT `width` / `height` ════════════════════════════════════════
 * `.card__frame` is a fixed 4:3 box with `overflow: hidden`. `fill` plus `object-fit:
 * cover` makes a photograph cover and crop to it, which is what the box was always drawn
 * for. Intrinsic width and height would either letterbox it or distort it, and would make
 * the layout depend on a number stored in a column — the reason the upload endpoint
 * reports the intrinsic size and nothing persists it. See `common/schemas/image.ts`.
 *
 * ═══ AND WHY THAT KEEPS `content-visibility: auto` WORKING ════════════════════════
 * `ProjectCard`'s header explains what `panel.css` buys: an offscreen card skips layout and
 * paint entirely, which is what makes 76 cards cost roughly what the dozen on screen cost.
 * A `fill` image is absolutely positioned, so it contributes nothing to layout and cannot
 * force one — the frame's size comes from its own `aspect-ratio` either way.
 */
import Image from 'next/image';
import { PLACEHOLDER_IMAGE_PATH, mediaUrl } from '@/common/constants/uploads';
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
        THE SAME FRAME, holding the same shape of child. Deliberately not `null` and
        deliberately not an empty `<span>`: the frame holds the card's proportions, and
        what is inside it must measure the same in both branches or a grid of mostly-empty
        cards would shift the first time somebody uploaded one photograph.
      */
      <span className="card__frame">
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
          fill
          sizes={CARD_IMAGE_SIZES}
          className="card__photo"
        />
      </span>
    );
  }

  return (
    <span className="card__frame">
      <Image
        src={mediaUrl(image.path)}
        /**
         * The record's own sentence, in the rendered locale. It is never empty — a path
         * with no alt text for this locale is treated as "no image" upstream and this
         * component receives `null` instead, so there is no path through here that emits an
         * undescribed photograph.
         */
        alt={image.alt}
        fill
        sizes={CARD_IMAGE_SIZES}
        // The rule that gives it `object-fit: cover` and the frame's hover scale lives in
        // `common/styles/route.css`.
        className="card__photo"
      />
    </span>
  );
}
