/**
 * A RECORD WITH NO PHOTOGRAPH SHOWS THE SHIPPED PLACEHOLDER — and never a drawing.
 *
 * ═══ THIS FILE REPLACES `drawing-identity.test.ts` ════════════════════════════════
 * That test lived in `modules/projects/components/__tests__/` and pinned the seed contract
 * the art layer made: `drawingSet(slug, types)[0]` drawn at the bare slug IS
 * `kindFor(slug, types)`, so the card in the grid and the first plate on the page were the
 * same picture. It was a real contract and it was easy to break by accident.
 *
 * Prompt 14 reversed the decision underneath it. There are no generated drawings on a card
 * or a detail page any more, so nothing in the application performs that arithmetic and a
 * test asserting it would pin a promise nobody makes. It was REPLACED rather than deleted —
 * a behaviour that loses its test loses the only thing that would notice it coming back —
 * and it moved here, beside the two components that own the rule, rather than staying in
 * `projects`: the rule is `common/`'s, and all three sections depend on it.
 *
 * (`drawingSet` and `kindFor` themselves are untouched in `common/lib/art/`, which keeps its
 * own unit tests. The five index columns still draw, through `draw()` and the constants in
 * `site.ts` — a different call path, and prompt 13's decision, not this one's.)
 *
 * ═══ WHAT PROMPT 15 CHANGED UNDERNEATH IT, AND WHAT IT DID NOT ════════════════════
 * The two assertions this file opened with have INVERTED, and the claim in its first line
 * with them. Prompt 15 gave an empty slot a fallback PICTURE again — one shipped bitmap,
 * `PLACEHOLDER_IMAGE_PATH`. What it did NOT do is bring back the per-record generated
 * drawings, which is exactly the distinction the `<svg>` assertions below still pin: an
 * empty card holds one `<img>` and no `<svg>`, and if `drawingSet` ever returns to this
 * path those assertions fail. The sentence prompt 14's version made — "and nothing else
 * either" — is the half that stopped being true.
 *
 * ═══ WHAT IS PINNED HERE ══════════════════════════════════════════════════════════
 * The four things that were argued over, so that reversing any of them is a failing test
 * rather than a silent change:
 *
 *  - An empty CARD keeps its frame, and now holds the placeholder inside it. The frame
 *    holds the grid's proportions; the picture inside makes a placeholder card and a
 *    photographed card identical to the layout.
 *  - An empty DETAIL HEAD renders ONE plate, not three. Three copies of one bitmap in a
 *    `2fr 1fr` grid is the "grey rectangles" failure `CardPlate`'s header warns about
 *    arriving by a different door; one plate reads as a page awaiting its photography.
 *  - The placeholder is DECORATIVE — `alt=""` at every call site. A real photograph's alt
 *    text is still never empty, and that assertion is unchanged below.
 *  - NEITHER slot renders an `<svg>`. The drawings did not come back.
 *
 * ═══ AND SINCE PROMPT 18, THE SHAPE ═══════════════════════════════════════════════
 * A photograph is no longer cropped to a fixed 4:3 box on projects, design and media. The
 * next block pins the contract: a MEASURED LANDSCAPE OR SQUARE photograph renders with its
 * own width and height and no `fill`, in a frame whose ratio is released (`--natural`, or
 * `--ar` on a detail plate); an UNMEASURED one keeps a fixed frame and `fill` (the CSS
 * contains it); the placeholder is always measured, at 1080 × 675, and landscape.
 *
 * ═══ AND SINCE PROMPT 20, ONE NARROWER REVERSAL ════════════════════════════════════
 * A measured PORTRAIT cover on a CARD (not a detail plate, not a band figure) is cropped
 * to that same fixed 4:3 frame instead — `--crop`, not `--natural` — at the owner's
 * request. `CardPlate`'s header has the full argument for why only the grid card's frame
 * does this.
 */
import { describe, expect, it } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { CardPlate } from '../CardPlate';
import { DetailPlates, HEAD_PLATE_COUNT } from '../DetailPlates';
import { GALLERY_INITIAL_COUNT, GalleryBand } from '../GalleryBand';
import {
  PLACEHOLDER_IMAGE_PATH,
  PLACEHOLDER_IMAGE_SIZE,
  UNKNOWN_IMAGE_SIZE,
} from '@/common/constants/uploads';
import type { LocaleImage } from '@/common/schemas/image';

/**
 * Stored paths are `YYYY/MM/<32 hex>.<ext>`; these are shaped like the real thing. Size
 * unknown by default — the state of a database with no upload volume — and `sized()` gives
 * one the displayed size a content service would have read from its file (prompt 18).
 */
const image = (n: number): LocaleImage => ({
  path: `2026/08/${String(n).repeat(32).slice(0, 32)}.jpg`,
  alt: `Photograph ${n}`,
  width: null,
  height: null,
});
const sized = (n: number, width: number, height: number): LocaleImage => ({
  ...image(n),
  width,
  height,
});

describe('CardPlate', () => {
  it('renders the frame with the placeholder inside it when there is no photograph', () => {
    const { container } = render(<CardPlate image={null} />);
    const frame = container.querySelector('.card__frame');

    // The frame survives — it is what holds the hairline, the ground and the reveal's
    // clip-path, so a card is a card with and without a picture.
    expect(frame).not.toBeNull();

    // Exactly ONE picture in it, and it is the placeholder. This assertion is the inverse
    // of the one prompt 14 wrote ("no `<img>`"); prompt 15 put a fallback picture back.
    const images = frame?.querySelectorAll('img') ?? [];
    expect(images).toHaveLength(1);
    expect(images[0]?.getAttribute('src')).toContain(encodeURIComponent(PLACEHOLDER_IMAGE_PATH));

    // DECORATIVE, so the alt text is empty — not "placeholder", not a dictionary string.
    // It describes no record, and 76 of them down a grid is noise to listen through.
    expect(images[0]?.getAttribute('alt')).toBe('');

    // And still NO generated `<svg>`. This half did not invert and is the point of the
    // distinction: prompt 15 restored a fallback PICTURE, not the per-record DRAWINGS.
    expect(frame?.querySelector('svg')).toBeNull();
  });

  it('renders the photograph, described, when there is one', () => {
    const { container } = render(<CardPlate image={image(1)} />);
    const img = container.querySelector('img');

    expect(img).not.toBeNull();
    // Never empty: a path with no alt text for this locale is treated as "no image"
    // upstream, so this component never receives an undescribed one.
    expect(img?.getAttribute('alt')).toBe('Photograph 1');
  });
});

describe('DetailPlates', () => {
  it('renders ONE placeholder plate for a record with no photographs', () => {
    // Inverted in prompt 15: this used to assert the component rendered nothing at all and
    // the page opened at its title. ONE is the whole decision — three copies of the same
    // bitmap in a `2fr 1fr` grid reads as a broken page, not a finished one.
    const { container } = render(<DetailPlates images={[]} />);
    const plates = container.querySelectorAll('.detail__plate');

    expect(plates).toHaveLength(1);
    // `data-count="1"` is what `route.css:456-458` keys the full-width `3 / 2` geometry
    // off. Without it the `2fr 1fr` grid leaves a hole where the other two plates were.
    expect(container.querySelector('.detail__plates')?.getAttribute('data-count')).toBe('1');

    const img = plates[0]?.querySelector('img');
    expect(img?.getAttribute('src')).toContain(encodeURIComponent(PLACEHOLDER_IMAGE_PATH));
    // Decorative here too, and no drawing came back with it.
    expect(img?.getAttribute('alt')).toBe('');
    expect(container.querySelector('svg')).toBeNull();
  });

  it('renders NOTHING for no photographs when the caller turns the placeholder off (prompt 31)', () => {
    const { container } = render(<DetailPlates images={[]} placeholder={false} />);
    expect(container).toBeEmptyDOMElement();
    // With photographs the switch changes nothing.
    const { container: withPhotos } = render(
      <DetailPlates images={[image(1)]} placeholder={false} />,
    );
    expect(withPhotos.querySelectorAll('.detail__plate')).toHaveLength(1);
  });

  it('renders as many plates as there are photographs, up to three', () => {
    for (const count of [1, 2, 3]) {
      const images = Array.from({ length: count }, (_, i) => image(i + 1));
      const { container } = render(<DetailPlates images={images} />);
      expect(container.querySelectorAll('.detail__plate')).toHaveLength(count);
    }
  });

  it('states the count on the container, which is what `route.css` styles one and two on', () => {
    // The rules for a one- and two-plate head key off this attribute. Without it the ported
    // `2fr 1fr` grid — drawn for exactly three boxes — leaves a hole where the third was.
    const { container } = render(<DetailPlates images={[image(1), image(2)]} />);
    expect(container.querySelector('.detail__plates')?.getAttribute('data-count')).toBe('2');
  });

  it('takes at most HEAD_PLATE_COUNT and leaves the rest to the band', () => {
    const images = Array.from({ length: 8 }, (_, i) => image(i + 1));
    const { container } = render(<DetailPlates images={images} />);
    expect(container.querySelectorAll('.detail__plate')).toHaveLength(HEAD_PLATE_COUNT);
  });

  it('never captions a plate — the caption named a GENERATOR, and there are none', () => {
    const { container } = render(<DetailPlates images={[image(1)]} />);
    expect(container.querySelector('figcaption')).toBeNull();
  });
});

describe('GalleryBand — the truncation prompt 14 lifted', () => {
  it('renders every photograph past the head, in stored order', () => {
    // The defect: a gallery longer than two was silently dropped. An editor could upload
    // eight photographs, watch the save succeed, and find five of them on no page at all.
    const images = Array.from({ length: 8 }, (_, i) => image(i + 1));
    const { container } = render(
      <GalleryBand
        images={images.slice(HEAD_PLATE_COUNT)}
        heading="Photographs"
        moreLabel="See more photos"
      />,
    );

    const rendered = [...container.querySelectorAll('img')].map(img => img.getAttribute('alt'));
    expect(rendered).toEqual([
      'Photograph 4',
      'Photograph 5',
      'Photograph 6',
      'Photograph 7',
      'Photograph 8',
    ]);
  });

  it('renders nothing when there is nothing left over', () => {
    // Which is every record today, and must not leave an empty heading on the page.
    const { container } = render(
      <GalleryBand images={[]} heading="Photographs" moreLabel="See more photos" />,
    );
    expect(container.firstChild).toBeNull();
  });

  it('names the section with its own heading, so it is a real landmark', () => {
    const { container } = render(
      <GalleryBand images={[image(4)]} heading="Photographs" moreLabel="See more photos" />,
    );
    const section = container.querySelector('section');
    const headingId = section?.getAttribute('aria-labelledby');

    expect(headingId).not.toBeNull();
    expect(container.querySelector(`#${headingId}`)?.textContent).toBe('Photographs');
  });
});

describe('GalleryBand — ten, then "See more photos" (prompt 16)', () => {
  /** Distinct 32-hex paths at any count; `image()` above repeats a digit, so 1 and 11 collide. */
  const many = (count: number): LocaleImage[] =>
    Array.from({ length: count }, (_, i) => ({
      path: `2026/09/${(i + 1).toString(16).padStart(32, '0')}.webp`,
      alt: `Photograph ${i + 1}`,
      width: null,
      height: null,
    }));
  const alts = (root: ParentNode) =>
    [...root.querySelectorAll('img')].map(img => img.getAttribute('alt'));

  it('shows every photograph, and no button, at exactly ten', () => {
    const { container } = render(
      <GalleryBand images={many(GALLERY_INITIAL_COUNT)} heading="Photographs" moreLabel="More" />,
    );
    expect(alts(container)).toHaveLength(GALLERY_INITIAL_COUNT);
    expect(screen.queryByRole('button', { name: 'More' })).toBeNull();
  });

  it('shows the first ten and does not MOUNT the rest until the button is pressed', async () => {
    const user = userEvent.setup();
    const { container } = render(
      <GalleryBand images={many(14)} heading="Photographs" moreLabel="See more photos" />,
    );

    // Not hidden: absent. A hidden image would still download and join the lightbox set.
    expect(alts(container)).toEqual(many(10).map(image => image.alt));
    await user.click(screen.getByRole('button', { name: 'See more photos' }));

    expect(alts(container)).toEqual(many(14).map(image => image.alt));
    expect(screen.queryByRole('button', { name: 'See more photos' })).toBeNull();
    // All fourteen are in ONE grid, in stored order, so the layout does not change.
    expect(container.querySelectorAll('.gband')).toHaveLength(1);
    expect(container.querySelectorAll('.gband > .gband__f')).toHaveLength(14);
  });
});

describe('true aspect ratios (prompt 18)', () => {
  /** `next/image` marks its mode on the element: `data-nimg="fill"`, or `"1"` when sized. */
  const isFill = (img: Element | null | undefined) => img?.getAttribute('data-nimg') === 'fill';

  describe('CardPlate', () => {
    it('renders a MEASURED LANDSCAPE photograph at its own size, in a frame that follows it', () => {
      const { container } = render(<CardPlate image={sized(1, 3000, 2000)} />);
      const frame = container.querySelector('.card__frame');
      const img = frame?.querySelector('img');

      // The frame's 4:3 is released, and the reveal's frame element is the same one it
      // always was.
      expect(frame?.classList.contains('card__frame--natural')).toBe(true);
      expect(frame?.classList.contains('card__frame--crop')).toBe(false);
      // The attributes are what the browser reserves the box from before the file arrives.
      expect(img?.getAttribute('width')).toBe('3000');
      expect(img?.getAttribute('height')).toBe('2000');
      expect(isFill(img)).toBe(false);
    });

    it('CROPS a measured PORTRAIT photograph into the fixed 4:3 frame (prompt 20)', () => {
      const { container } = render(<CardPlate image={sized(1, 2000, 3000)} />);
      const frame = container.querySelector('.card__frame');
      const img = frame?.querySelector('img');

      // The grid card's frame is fixed and pargar's, unlike the detail pages: a portrait
      // is cropped to it (`route.css`'s `object-fit: cover`), not shown tall.
      expect(frame?.classList.contains('card__frame--natural')).toBe(false);
      expect(frame?.classList.contains('card__frame--crop')).toBe(true);
      // ~~`fill`~~ Sized since prompt 40: `route.css` draws the crop from 768px and releases
      // it below, which an inline `fill` style would forbid.
      expect(isFill(img)).toBe(false);
      expect(img?.getAttribute('height')).toBe('3000');
    });

    it('renders an UNMEASURED photograph at the nominal size, in a frame that follows it', () => {
      // A database copy with no upload volume, CI's fixture, the first minute after a deploy.
      // ~~The fixed 4:3 frame and `fill`~~ (prompt 40): the box is the nominal 4:3 until the
      // file loads, then the photograph's own shape — the one thing this file cannot see.
      const { container } = render(<CardPlate image={image(1)} />);
      const frame = container.querySelector('.card__frame');
      const img = frame?.querySelector('img');

      expect(frame?.classList.contains('card__frame--natural')).toBe(true);
      expect(isFill(img)).toBe(false);
      expect(img?.getAttribute('width')).toBe(String(UNKNOWN_IMAGE_SIZE.width));
      expect(img?.getAttribute('height')).toBe(String(UNKNOWN_IMAGE_SIZE.height));
    });

    it('renders the placeholder at its own 1080 × 675, not with `fill`', () => {
      const { container } = render(<CardPlate image={null} />);
      const img = container.querySelector('.card__frame--natural img');

      expect(img?.getAttribute('width')).toBe(String(PLACEHOLDER_IMAGE_SIZE.width));
      expect(img?.getAttribute('height')).toBe(String(PLACEHOLDER_IMAGE_SIZE.height));
      expect(isFill(img)).toBe(false);
    });
  });

  describe('the `tile` variant (prompt 25)', () => {
    // ~~with `fill`~~ Every tile image is SIZED since prompt 40: `route.css` draws the square
    // crop from 768px and releases it below, where the photograph is its own shape.
    it('crops a LANDSCAPE cover to the fixed square, as a sized image', () => {
      const { container } = render(<CardPlate image={sized(1, 3000, 2000)} variant="tile" />);
      const frame = container.querySelector('.card__frame');
      const img = frame?.querySelector('img');

      expect(frame?.classList.contains('card__frame--square')).toBe(true);
      expect(frame?.classList.contains('card__frame--natural')).toBe(false);
      expect(frame?.classList.contains('card__frame--crop')).toBe(false);
      expect(isFill(img)).toBe(false);
      expect(img?.getAttribute('width')).toBe('3000');
      expect(img?.getAttribute('alt')).toBe('Photograph 1');
    });

    it('crops a PORTRAIT cover to the same fixed square, as a sized image', () => {
      const { container } = render(<CardPlate image={sized(1, 2000, 3000)} variant="tile" />);
      const frame = container.querySelector('.card__frame');

      expect(frame?.classList.contains('card__frame--square')).toBe(true);
      expect(isFill(frame?.querySelector('img'))).toBe(false);
      expect(frame?.querySelector('img')?.getAttribute('height')).toBe('3000');
    });

    it('crops an UNMEASURED photograph to the same fixed square too, at the nominal size', () => {
      const { container } = render(<CardPlate image={image(1)} variant="tile" />);
      const frame = container.querySelector('.card__frame');
      const img = frame?.querySelector('img');

      expect(frame?.classList.contains('card__frame--square')).toBe(true);
      expect(isFill(img)).toBe(false);
      expect(img?.getAttribute('width')).toBe(String(UNKNOWN_IMAGE_SIZE.width));
    });

    it('crops the PLACEHOLDER to the square too, decorative, at its own size', () => {
      const { container } = render(<CardPlate image={null} variant="tile" />);
      const frame = container.querySelector('.card__frame');
      const img = frame?.querySelector('img');

      expect(frame?.classList.contains('card__frame--square')).toBe(true);
      expect(img?.getAttribute('src')).toContain(encodeURIComponent(PLACEHOLDER_IMAGE_PATH));
      expect(img?.getAttribute('alt')).toBe('');
      expect(isFill(img)).toBe(false);
      expect(img?.getAttribute('width')).toBe(String(PLACEHOLDER_IMAGE_SIZE.width));
    });

    it('defaults to `split` when no variant is given — `ProjectCard` is unaffected', () => {
      const { container } = render(<CardPlate image={sized(1, 3000, 2000)} />);
      const frame = container.querySelector('.card__frame');

      expect(frame?.classList.contains('card__frame--square')).toBe(false);
      expect(frame?.classList.contains('card__frame--natural')).toBe(true);
    });
  });

  describe('DetailPlates', () => {
    const ar = (plate: Element | undefined) =>
      (plate as HTMLElement | undefined)?.style.getPropertyValue('--ar');

    it('puts each measured photograph’s ratio on its plate as ONE custom property', () => {
      const { container } = render(
        <DetailPlates images={[sized(1, 3000, 2000), sized(2, 2000, 3000), image(3)]} />,
      );
      const plates = [...container.querySelectorAll('.detail__plate')];

      expect(ar(plates[0])).toBe('3000 / 2000');
      expect(ar(plates[1])).toBe('2000 / 3000');
      // Unmeasured: no `--ar` and ~~the old 4:3 frame~~ `--natural` (prompt 40): the image at
      // the nominal size sets the plate's height, then its own shape once loaded.
      expect(ar(plates[2])).toBe('');
      expect(plates[2]?.classList.contains('detail__plate--natural')).toBe(true);
      expect(plates[0]?.classList.contains('detail__plate--natural')).toBe(false);
      // And nothing else inline: `--ar` is the only style this component writes.
      expect((plates[0] as HTMLElement).getAttribute('style')).toBe('--ar: 3000 / 2000;');

      expect(isFill(plates[0]?.querySelector('img'))).toBe(false);
      expect(plates[0]?.querySelector('img')?.getAttribute('width')).toBe('3000');
      expect(isFill(plates[2]?.querySelector('img'))).toBe(false);
      expect(plates[2]?.querySelector('img')?.getAttribute('width')).toBe(
        String(UNKNOWN_IMAGE_SIZE.width),
      );
    });

    it('hints each plate at its share of the row, which the ratios decide', () => {
      // A justified row: widths proportional to ratios. 3:2 and 2:3 share 81vw as
      // 1.5 / 2.1667 and 0.6667 / 2.1667 — 56.1vw and 24.9vw, rounded up.
      const { container } = render(
        <DetailPlates images={[sized(1, 3000, 2000), sized(2, 2000, 3000)]} />,
      );
      const sizes = [...container.querySelectorAll('.detail__plate img')].map(img =>
        img.getAttribute('sizes'),
      );
      expect(sizes[0]).toMatch(/, 57vw$/);
      expect(sizes[1]).toMatch(/, 25vw$/);
    });

    it('prefixes the hint with the column from 1024px — 10/12, and the split body 5/12 of it', () => {
      // 81vw × 10/12 = 67.5 → 68vw; × 5/12 more = 28.1 → 29vw. The row shares that width by
      // ratio as before (1.5 of 2.1667 → 47.1 → 48vw of 68), and the full-width strings follow.
      const images = [sized(1, 3000, 2000), sized(2, 2000, 3000)];
      const hint = (fraction?: number) =>
        [
          ...render(
            <DetailPlates images={images} columnFraction={fraction} />,
          ).container.querySelectorAll('.detail__plate img'),
        ].map(img => img.getAttribute('sizes'));

      const full = hint();
      expect(full[0]).not.toContain('(min-width: 1024px)');
      const column = hint(10 / 12);
      expect(column[0]).toBe(`(min-width: 1024px) 48vw, ${full[0]}`);
      const body = hint((10 / 12) * (5 / 12));
      expect(body[0]).toBe(`(min-width: 1024px) 21vw, ${full[0]}`);

      // One plate: capped at 80vh tall once the column is wide enough, else the column.
      const [solo] = [
        ...render(
          <DetailPlates images={[sized(1, 3000, 2000)]} columnFraction={10 / 12} />,
        ).container.querySelectorAll('.detail__plate img'),
      ];
      expect(solo?.getAttribute('sizes')).toMatch(
        /^\(min-width: 1024px\) and \(min-aspect-ratio: 120000\/68000\) 120vh, \(min-width: 1024px\) 68vw, /,
      );
    });

    it('lifts the one-plate 80vh cap below 768px: the hint is the whole column there', () => {
      // Prompt 40: a portrait plate is the full column width on a phone (`route.css`).
      const { container } = render(<DetailPlates images={[sized(1, 2000, 3000)]} />);
      expect(container.querySelector('.detail__plate img')?.getAttribute('sizes')).toMatch(
        /^\(max-width: 767px\) 84vw, /,
      );
    });

    it('gives the placeholder plate its own ratio', () => {
      const { container } = render(<DetailPlates images={[]} />);
      const { width, height } = PLACEHOLDER_IMAGE_SIZE;
      expect(ar(container.querySelector('.detail__plate') ?? undefined)).toBe(
        `${width} / ${height}`,
      );
    });
  });

  describe('GalleryBand', () => {
    // ~~keeps an unmeasured one's~~ Since prompt 40 BOTH are released: the unmeasured figure
    // renders at the nominal size and becomes its own shape as it loads.
    it('releases every figure’s frame, a measured one and an unmeasured one', () => {
      const { container } = render(
        <GalleryBand
          images={[sized(4, 2000, 3000), image(5)]}
          heading="Photographs"
          moreLabel="See more photos"
        />,
      );
      const figures = [...container.querySelectorAll('.gband__f')];

      expect(figures[0]?.classList.contains('gband__f--natural')).toBe(true);
      expect(figures[0]?.querySelector('img')?.getAttribute('height')).toBe('3000');
      expect(isFill(figures[0]?.querySelector('img'))).toBe(false);

      expect(figures[1]?.classList.contains('gband__f--natural')).toBe(true);
      expect(isFill(figures[1]?.querySelector('img'))).toBe(false);
      expect(figures[1]?.querySelector('img')?.getAttribute('height')).toBe(
        String(UNKNOWN_IMAGE_SIZE.height),
      );
    });
  });
});
