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
 *  - ~~A photograph whose size is NOT known … keeps the old 4:3 frame, `fill`, but `contain`
 *    instead of `cover`.~~ SINCE PROMPT 40 it takes the `--natural` branch with the nominal
 *    `UNKNOWN_IMAGE_SIZE`, and becomes its own shape as it loads. The original bullet:
 *    A photograph whose size is NOT known (the file could not be read: a dev copy of the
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
 *
 * ═══ THE `tile` VARIANT: PARGAR'S SQUARE, FOR DESIGN AND MEDIA ONLY (prompt 25) ═══════
 * `ProjectCard` keeps the four branches above exactly as prompt 18 and 20 left them —
 * `variant` defaults to `'split'`, which is all of the above unchanged. `DesignCard` and
 * `MediaCard` pass `variant="tile"` instead: pargar's `/design` and `/media` card is a
 * picture then a title, and the picture is a fixed SQUARE crop whatever the photograph's
 * measured shape — landscape, portrait, unmeasured, or the placeholder alike. There is no
 * branching left to do once `tile` is chosen: `fill` + `object-fit: cover` on a new fixed
 * `.card__frame--square` (`aspect-ratio: 1`, `route.css`) is the whole variant, same `span
 * .card__frame` element so the hairline border, the `--s-1` ground, the reveal's
 * `clip-path` and the hover scale all still apply exactly as they do on `split`.
 *
 * ═══ BELOW 768px EVERY PHOTOGRAPH IS ITS OWN SHAPE, FULL WIDTH (prompt 40) ═══════════
 * The owner asked for every photograph on a phone to be the full width of its column at its
 * own aspect ratio — no crop, no bars. So neither variant uses `fill` any more (it writes an
 * inline `position: absolute; height: 100%` no stylesheet can undo): the image always has a
 * `width` / `height`, and `route.css` draws the desktop crops (`--crop`'s 4:3, `--square`'s
 * 1:1) from 768px and releases them below. The split card stacks there, the picture above
 * its text; the tiles go one a row. The `sizes` strings below were re-derived for it. See
 * AGENTS.md, prompt 40, 40.4 — this supersedes 20.5's and prompt 25's crops on phones only.
 */
import Image from 'next/image';
import {
  PLACEHOLDER_IMAGE_PATH,
  PLACEHOLDER_IMAGE_SIZE,
  UNKNOWN_IMAGE_SIZE,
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
 *   ~~<768      one card a row: card 84vw; frame 42vw − 0.75rem               → 42vw~~
 *   <768      prompt 40: the card stacks, the frame is the whole card       → 84vw
 *
 * Getting it wrong is not cosmetic: too small serves a blurry image on a wide screen, and
 * too large hands every card in a 76-card grid a variant several times its frame's size.
 */
// ~~<768: one card a row: card 84vw; frame 42vw − 0.75rem → 42vw~~ SINCE PROMPT 40 the card
// stacks below 768px and the frame is the whole card: 84vw.
const CARD_IMAGE_SIZES =
  '(max-width: 767px) 84vw, (max-width: 900px) 21vw, (max-width: 991px) 13vw, 15vw';

/**
 * DERIVED FROM THE TILE GRID, band by band like `CARD_IMAGE_SIZES` above — but the tile's
 * own column-count breakpoints are pargar's (992px and 576px, `route.css`'s `.grid--tiles`),
 * not this site's rail-stack breakpoints, so the two derivations diverge below 992px.
 *
 * The CONTENT COLUMN is the same one `CARD_IMAGE_SIZES` uses — the stage less the rail less
 * the route gap, until the rail stacks at 900px, where it is the whole stage — re-verified
 * here rather than trusted:
 *
 *   ≥1143px   content 60vw − 2rem (rail at its grown 21vw)
 *   992–1142  content 81vw − 17rem (rail at its 15rem floor, `--stage-x` still 9.5vw)
 *   901–991   content 84vw − 17rem (rail still at its floor, `--stage-x` now 8vw)
 *   ≤900      the rail stacks: content 84vw
 *
 * A tile is a THIRD of the content column above 992px, a HALF from 576 to 991.98px, and the
 * whole column below ~~576px~~ 768px since prompt 40 (`.grid--tiles`), less the gaps BETWEEN tiles only — `gap` sizes
 * the space between tracks, not around them, so three tiles subtract two `--tile-gap-x`
 * (1.2vw) and two subtract one (0.6vw):
 *
 *   ≥1143px   (58.8vw − 2rem) / 3 = 19.6vw − 0.667rem, open-ended upward         → 20vw
 *   992–1142  (79.8vw − 17rem) / 3 = 26.6vw − 5.667rem, 17.4vw at 992 to 18.7vw  → 19vw
 *   901–991   (83.4vw − 17rem) / 2 = 41.7vw − 8.5rem, 26.6vw at 901 to 28.0vw    → 28vw
 *   768–900   (84vw − 0.6vw) / 2 = 41.7vw, flat (no rail, no `rem` term)         → 42vw
 *   <768      84vw / 1 = 84vw, flat (~~<576~~ since prompt 40)                   → 84vw
 *
 * Rounded UP throughout, the same rule `CARD_IMAGE_SIZES` states: too small is a blurry
 * square, too large only wastes bytes. The 901–991 and 768–900 bands are worth reading
 * side by side — the rail's disappearance at 900px roughly DOUBLES a tile's width, the same
 * jump `CARD_IMAGE_SIZES`'s own 901–991 / 768–900 pair already shows.
 */
// ~~`(max-width: 575px) 84vw`~~ SINCE PROMPT 40 the tiles are one a row below 768px, not
// below 576px (`route.css`), so the 84vw band reaches 767px and the 42vw band starts at 768.
const TILE_IMAGE_SIZES =
  '(max-width: 767px) 84vw, (max-width: 900px) 42vw, (max-width: 991px) 28vw, ' +
  '(max-width: 1142px) 19vw, 20vw';

export interface CardPlateProps {
  /** The record's photograph for this locale, or `null` — see `common/schemas/image.ts`. */
  image: LocaleImage | null;
  /**
   * `'split'` (the default) is `ProjectCard`'s frame, unchanged since prompt 18/20: the
   * frame follows a landscape photograph, crops a portrait to 4:3, and pillarboxes an
   * unmeasured one. `'tile'` is `DesignCard` and `MediaCard`'s pargar square (prompt 25):
   * every branch above collapses to one fixed `aspect-ratio: 1` crop.
   */
  variant?: 'split' | 'tile';
}

export function CardPlate({ image, variant = 'split' }: CardPlateProps) {
  if (variant === 'tile') {
    /*
      ~~`fill`~~ A PLAIN IMAGE WITH A SIZE IN EVERY BRANCH (prompt 40). `fill` writes
      `position: absolute; height: 100%` INLINE, which no stylesheet can undo, and below 768px
      the tile is no longer a square: it is the photograph at its own shape, full width. So
      the image always carries a `width` / `height` — the measured one, the placeholder's, or
      `UNKNOWN_IMAGE_SIZE` — and `route.css` reproduces the square crop from 768px with an
      absolutely positioned, `cover` image (what `fill` did), and releases it below.
    */
    const frameClassName = 'card__frame card__frame--square';
    if (!image) {
      return (
        <span className={frameClassName}>
          <Image
            src={PLACEHOLDER_IMAGE_PATH}
            // DECORATIVE — see the `split` branch below for the full argument.
            alt=""
            width={PLACEHOLDER_IMAGE_SIZE.width}
            height={PLACEHOLDER_IMAGE_SIZE.height}
            sizes={TILE_IMAGE_SIZES}
            className="card__photo"
          />
        </span>
      );
    }

    const { width, height } = knownSize(image);
    return (
      <span className={frameClassName}>
        <Image
          src={mediaUrl(image.path)}
          alt={image.alt}
          width={width}
          height={height}
          sizes={TILE_IMAGE_SIZES}
          className="card__photo"
        />
      </span>
    );
  }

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
  const measured = image.width !== null && image.height !== null;
  const { width, height } = knownSize(image);

  /*
    ~~Size unknown: the fixed 4:3 frame, the photograph CONTAINED in it.~~ SINCE PROMPT 40 an
    unmeasured photograph takes the `--natural` branch below with `UNKNOWN_IMAGE_SIZE`: the box
    reserves a 4:3 until the file loads and then becomes the photograph's own shape. Nothing
    knows it is a portrait, so it is not cropped.
  */
  if (measured && height > width) {
    return (
      // A known PORTRAIT: cropped to the fixed 4:3 frame, not shown tall (prompt 20), from
      // 768px. ~~`fill`~~ A sized image since prompt 40, which `route.css` positions over the
      // frame and crops with `cover` — and below 768px shows whole, at its own shape.
      <span className="card__frame card__frame--crop">
        <Image
          src={src}
          alt={image.alt}
          width={width}
          height={height}
          sizes={CARD_IMAGE_SIZES}
          className="card__photo"
        />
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
        width={width}
        height={height}
        sizes={CARD_IMAGE_SIZES}
        // `width: 100%; height: auto` and the frame's hover scale live in
        // `common/styles/route.css`.
        className="card__photo"
      />
    </span>
  );
}

/** The measured size, or the nominal `UNKNOWN_IMAGE_SIZE` the photograph replaces on load. */
function knownSize(image: LocaleImage): { width: number; height: number } {
  return image.width !== null && image.height !== null
    ? { width: image.width, height: image.height }
    : UNKNOWN_IMAGE_SIZE;
}
