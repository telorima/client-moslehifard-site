// src/common/components/collection/DetailPlates.tsx
/**
 * The plates at the head of a detail page — up to three of the record's photographs, or
 * ONE placeholder when it has none.
 *
 * PROMOTED IN PROMPT 5 out of `modules/projects/components/ProjectDetail.tsx`; ported from
 * `legacy/js/ui/panel.js:94`, which every one of the three detail views called.
 *
 * ═══ ~~THE SEED CONTRACT~~ THERE ARE NO DRAWINGS HERE ANY MORE (prompt 14) ════════
 * This file used to own the arithmetic that made the first plate and the card show the same
 * generated picture — `drawingSet(seed, types)[0]` at the bare seed being `kindFor(seed,
 * types)` — with plates two and three seed-offset so one generator did not draw the same
 * geometry twice on one page. That is gone with the drawings themselves: prompt 14 reversed
 * the "a record with no image keeps its generated drawing" decision, so a slot with no
 * photograph renders nothing rather than art. `CardPlate`'s header carries the argument
 * that was overturned and the cost of overturning it.
 *
 * Consequences worth naming, because each was a real property of the old file:
 *
 *  - `seed`, `types` and `dictionary` are no longer props. Nothing here is seeded and
 *    nothing here is captioned — the figcaption named the GENERATOR ("Elevation"), which is
 *    meaningless over a photograph and false under one.
 *  - `modules/projects/components/__tests__/drawing-identity.test.ts` pinned that identity
 *    and is REPLACED, not deleted, by `__tests__/plates.test.tsx` beside this file, which
 *    pins the rule that took its place. See AGENTS.md.
 *
 * ═══ AS MANY PLATES AS THERE ARE PHOTOGRAPHS, UP TO THREE (decision 5.3) ══════════
 * ~~`.detail__plates` is a `2fr 1fr` grid whose first child spans both rows, which is exactly
 * three boxes.~~ With fewer photographs the head renders fewer boxes and `data-count` states
 * how many (`route.css`).
 *
 * ═══ A JUSTIFIED ROW, AT EACH PHOTOGRAPH'S OWN SHAPE (prompt 18, decision iii) ═════
 * The `2fr 1fr` head with a spanning first plate assumed three LANDSCAPE boxes and cropped
 * every photograph to fit them, so a portrait was shown as a landscape slice. Now the plates
 * share ONE height and each is as wide as its own ratio needs: each plate carries its ratio
 * as `--ar` (`style`, the one inline style this allows) and `route.css` gives it
 * `flex: calc(var(--ar)) 1 0` and `aspect-ratio: var(--ar)`. Widths proportional to ratios at
 * a shared height is exactly a justified row, so no plate is letterboxed and none is
 * cropped. One plate is capped at the content width AND at 80vh tall, so a portrait hero
 * does not run off the screen; below 900px the plates stack, full width, each at its ratio.
 *
 * ~~A plate whose photograph's size could not be read (no upload volume — a dev copy, CI's
 * fixture) has no `--ar`, falls back to the old frame (4:3, or 3:2 alone) and CONTAINS the
 * photograph in it on the `--s-1` ground.~~ SINCE PROMPT 40 such a plate is `--natural`: no
 * `--ar`, no fixed frame, and the image — a plain `next/image` at the nominal
 * `UNKNOWN_IMAGE_SIZE`, not `fill` — sets the plate's height, a 4:3 until the file loads and
 * the photograph's own shape after. In a row it keeps the 4:3 share of the width (`sizes`
 * still shares out `FALLBACK_RATIO`), so the row is no longer one height; nothing is
 * pillarboxed. Production hit this branch for EVERY photograph after a deploy until prompt
 * 40's cache-life fix (`common/services/image-sizes.ts`). The placeholder's size is known and
 * it gets one.
 *
 * BELOW 768px (prompt 40) the one-plate cap of 80vh is lifted: a portrait plate is the full
 * column width at its own shape, as the owner asked of every photograph on a phone.
 * `soloSizes` says 84vw there.
 *
 * ═══ WITH NONE: ~~NOTHING~~ ONE PLACEHOLDER PLATE (prompt 15, open decision i) ═════
 * Until prompt 15 this returned `null` and a record with no photographs opened straight at
 * its title. It renders ONE plate holding the shipped placeholder instead, at
 * `data-count={1}` — so the head is the one-plate geometry (since prompt 18, the
 * placeholder's own 8:5 at the content width), and the page has a picture where every
 * other detail page has one.
 *
 * THE COUNT IS THE WHOLE DECISION, and this header is why it is ONE rather than three.
 * Keeping all three boxes and filling each with the same bitmap is the "grey rectangles"
 * failure `CardPlate`'s header warns about wearing a costume: three IDENTICAL pictures in a
 * `2fr 1fr` grid at the top of every one of 76 project pages reads as a broken page, not a
 * finished one. One plate reads as a page whose photography has not been uploaded, which is
 * the truth. The paragraph this replaces made the same argument against three EMPTY boxes;
 * it is preserved because it is the reasoning, not the conclusion, that generalized:
 *
 *   "The alternative — keeping three boxes and leaving the empty ones empty — is the 'grey
 *   rectangles' failure `CardPlate`'s header warns about, arriving through a different
 *   door: three empty boxes at the top of every one of 76 project pages."
 *
 * SINCE PROMPT 31 A CALLER MAY ASK FOR NOTHING INSTEAD (`placeholder={false}`): a design work
 * or media entry whose owner switched its cover off and that has no gallery renders no photos
 * section at all. That is the owner's explicit request, not the no-photographs-yet case this
 * header argues about, so the project page, which never passes it, keeps its placeholder.
 *
 * The card's call and this one now AGREE where they used to differ, and for one reason:
 * both slots have a picture in every state. What is still different is the COUNT — a card
 * has one frame either way, and a head that would hold three holds one.
 *
 * ═══ THE FOURTH PHOTOGRAPH ONWARD ═════════════════════════════════════════════════
 * `GalleryBand` renders them, below the specs. Until prompt 14 they were TRUNCATED here and
 * this header recorded that as a known limit needing "a second band below the specs with
 * its own geometry, which is a design decision this prompt had no mandate to make". That is
 * the band; `HEAD_PLATE_COUNT` is the number the two share so the page cannot show one
 * photograph twice or drop one between them.
 */
import Image from 'next/image';
import type { CSSProperties } from 'react';
import { LightboxTrigger } from '@/common/components/lightbox';
import {
  PLACEHOLDER_IMAGE_PATH,
  PLACEHOLDER_IMAGE_SIZE,
  UNKNOWN_IMAGE_SIZE,
  mediaUrl,
} from '@/common/constants/uploads';
import type { LocaleImage } from '@/common/schemas/image';

/**
 * How many photographs the head takes before `GalleryBand` gets the rest.
 *
 * Exported because the two components must agree: a detail page slices its own image list
 * with this and hands the tail to the band. Two copies of the number is one page rendering
 * its third photograph twice.
 */
export const HEAD_PLATE_COUNT = 3;

/**
 * The frame an unmeasured plate falls back to — the head's old boxes: 4:3 in a row, 3:2
 * alone. `route.css` spells the same two numbers as `var(--ar, 4 / 3)` and
 * `var(--ar, 3 / 2)`; they are here too because `sizes` has to share them out.
 */
const FALLBACK_RATIO = 4 / 3;
const FALLBACK_SOLO_RATIO = 3 / 2;

/**
 * DERIVED FROM THE LAYOUT, NOT GUESSED — and, since prompt 18, from each photograph too.
 *
 * A detail page is a `route--solo`, so `.route__main` is the whole stage: the viewport less
 * `--stage-x` on both sides, 81vw at ≥992px and 84vw below. The plates share that width in
 * proportion to their ratios (a justified row: one height, `flex-grow` = the ratio), so
 * plate i is `content × rᵢ / Σr`, less a share of the 1rem gaps — dropped, which rounds UP,
 * the safe direction. Below 900px the plates stack and each is the full 84vw.
 *
 * The ratios are known on the server, so the string is exact per plate rather than a
 * worst case: three landscape plates each get ~27vw where the old grid hinted 60vw and
 * 30vw. `Math.ceil` again rounds up.
 */
function rowSizes(ratio: number, total: number): string {
  const share = ratio / total;
  return `(max-width: 900px) 84vw, (max-width: 991px) ${Math.ceil(84 * share)}vw, ${Math.ceil(81 * share)}vw`;
}

/**
 * ONE plate is the content width OR 80vh tall, whichever is smaller — `route.css` caps it
 * at `min(100%, 80vh × ratio)` so a portrait hero does not run off the screen. The width is
 * therefore `80 × r` vh once the viewport is wider than `80r / C` (C the content width in
 * vw), which is a `min-aspect-ratio` media condition; the integers keep it a legal ratio.
 * Checked widest band first, the same order the cap resolves in.
 */
function soloSizes(ratio: number): string {
  const tall = Math.ceil(80 * ratio);
  const past = (content: number) =>
    `(min-aspect-ratio: ${Math.round(80 * ratio * 1000)}/${content * 1000})`;
  return [
    // Below 768px the 80vh cap is lifted (prompt 40, `route.css`): the plate is the column.
    '(max-width: 767px) 84vw',
    `(max-width: 991px) and ${past(84)} ${tall}vh`,
    '(max-width: 991px) 84vw',
    `${past(81)} ${tall}vh`,
    '81vw',
  ].join(', ');
}

/**
 * ~~THE SPLIT LAYOUT'S START COLUMN (prompt 28). From 1024px a design work or media entry laid
 * out as `'split'` puts these plates in HALF the content column: `(81vw − gap) / 2`, rounded
 * up to 41vw.~~ SINCE PROMPT 31 THE HINT TAKES A FRACTION. On design and media everything under
 * the header sits in `.detail__body`, 10/12 of the content width from 1024px
 * (`DETAIL_BODY_FRACTION`, `--detail-body-w` in `globals.css`), and the split's body column is
 * 5/12 of that (`SPLIT_BODY_SHARE`, the `7fr 5fr` grid in `route.css`). The caller passes the
 * product as `columnFraction`; from 1024px the plates' column is `81 × fraction` vw — 68vw =
 * ⌈81 × 10/12⌉ for the column, 29vw = ⌈81 × 10/12 × 5/12⌉ for the split's body column — and the
 * same arithmetic as `rowSizes` and `soloSizes` runs on that width, as a prefix those strings
 * follow. Below 1024px the column is the full content width again. The gaps are dropped, which
 * rounds UP, the safe direction. `total` is `null` for one plate.
 */
const COLUMN_FROM = '(min-width: 1024px)';

/** `.detail__body`'s share of the content width from 1024px — `--detail-body-w`. */
export const DETAIL_BODY_FRACTION = 10 / 12;
/** The split's body column's share of `.detail__body` — the `5fr` of `7fr 5fr`. */
export const SPLIT_BODY_SHARE = 5 / 12;

function columnSizes(fraction: number, ratio: number, total: number | null): string {
  const column = Math.ceil(81 * fraction);
  if (total !== null) return `${COLUMN_FROM} ${Math.ceil((column * ratio) / total)}vw`;
  const past = `(min-aspect-ratio: ${Math.round(80 * ratio * 1000)}/${column * 1000})`;
  return `${COLUMN_FROM} and ${past} ${Math.ceil(80 * ratio)}vh, ${COLUMN_FROM} ${column}vw`;
}

/** `w / h` for `aspect-ratio` and `flex-grow`, or `undefined` when the size is unknown. */
function arStyle(width: number | null, height: number | null): CSSProperties | undefined {
  // A custom property is not in `CSSProperties`' key set, hence the one widening cast.
  return width && height ? ({ '--ar': `${width} / ${height}` } as CSSProperties) : undefined;
}

export interface DetailPlatesProps {
  /**
   * The record's photographs for this locale, cover first, then the gallery in its stored
   * order. Empty for a record with none, which is the normal case today — and then this
   * component renders one placeholder plate.
   */
  images?: readonly LocaleImage[];
  /**
   * The plates' column as a fraction of the content width from 1024px (prompt 31; it replaced
   * prompt 28's `inSplitColumn`). `1`, the default, is the full content width — the project
   * page. Only the `sizes` hint changes, so the browser does not fetch a full-width photograph
   * for a narrower plate; the geometry is the stylesheet's. See `columnSizes`.
   */
  columnFraction?: number;
  /**
   * `false` renders NOTHING when there are no images, instead of the placeholder plate
   * (prompt 31): a design work or media entry whose owner switched its cover off and that has
   * no gallery asked for the photograph to go away, not for a grey stand-in. Default `true` —
   * the project page keeps its placeholder.
   */
  placeholder?: boolean;
}

export function DetailPlates({
  images = [],
  columnFraction = 1,
  placeholder = true,
}: DetailPlatesProps) {
  const plates = images.slice(0, HEAD_PLATE_COUNT);
  const withColumn = (sizes: string, ratio: number, total: number | null) =>
    columnFraction < 1 ? `${columnSizes(columnFraction, ratio, total)}, ${sizes}` : sizes;

  if (plates.length === 0) {
    if (!placeholder) return null;
    const { width, height } = PLACEHOLDER_IMAGE_SIZE;
    return (
      // ONE plate, not three — see the header. `data-count="1"` is the same attribute the
      // photographed one-image case writes, so the empty head takes the same geometry
      // rather than needing a rule of its own.
      <div className="detail__plates" data-count={1}>
        <figure className="detail__plate" style={arStyle(width, height)}>
          <Image
            src={PLACEHOLDER_IMAGE_PATH}
            /* Decorative: it describes no record. See `PLACEHOLDER_IMAGE_PATH`. */
            alt=""
            width={width}
            height={height}
            sizes={withColumn(soloSizes(width / height), width / height, null)}
            className="detail__photo"
          />
        </figure>
      </div>
    );
  }

  const fallback = plates.length === 1 ? FALLBACK_SOLO_RATIO : FALLBACK_RATIO;
  const ratios = plates.map(image =>
    image.width && image.height ? image.width / image.height : fallback,
  );
  const total = ratios.reduce((sum, ratio) => sum + ratio, 0);

  return (
    /*
      `data-count` rather than `:has()`: the count is a fact the component already knows, and
      naming it in the markup makes the one-plate case greppable from the stylesheet instead
      of inferred from a selector. The rules are in `route.css`.
    */
    <div className="detail__plates" data-count={plates.length}>
      {plates.map((image, i) => {
        const sizes =
          plates.length === 1
            ? withColumn(soloSizes(ratios[i]!), ratios[i]!, null)
            : withColumn(rowSizes(ratios[i]!, total), ratios[i]!, total);
        const src = mediaUrl(image.path);
        return (
          /*
            Keyed on the PATH. A stored path carries 16 random bytes and is generated per
            upload, so it is unique within a record and stable across a reorder — which an
            index is not: reordering a gallery would otherwise re-key every plate after the
            one that moved and remount images that did not change.
          */
          <figure
            className={
              image.width && image.height ? 'detail__plate' : 'detail__plate detail__plate--natural'
            }
            key={image.path}
            style={arStyle(image.width, image.height)}
          >
            {/* Opens in the layout's lightbox, in one set with the `GalleryBand` below. */}
            <LightboxTrigger src={src} alt={image.alt}>
              {/* Measured: the plate is already this photograph's shape (`--ar`), so the
                  image simply fills it — no crop, no bars. ~~Unmeasured: the fallback frame,
                  the photograph CONTAINED in it.~~ Unmeasured (prompt 40): the plate is
                  `--natural` and the image, at the nominal `UNKNOWN_IMAGE_SIZE`, sets its
                  height — a 4:3 until the file loads, then the photograph's own shape. */}
              <Image
                src={src}
                alt={image.alt}
                width={image.width ?? UNKNOWN_IMAGE_SIZE.width}
                height={image.height ?? UNKNOWN_IMAGE_SIZE.height}
                sizes={sizes}
                className="detail__photo"
              />
            </LightboxTrigger>
          </figure>
        );
      })}
    </div>
  );
}
