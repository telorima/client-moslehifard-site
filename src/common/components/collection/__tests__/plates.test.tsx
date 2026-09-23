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
 */
import { describe, expect, it } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { CardPlate } from '../CardPlate';
import { DetailPlates, HEAD_PLATE_COUNT } from '../DetailPlates';
import { GALLERY_INITIAL_COUNT, GalleryBand } from '../GalleryBand';
import { PLACEHOLDER_IMAGE_PATH } from '@/common/constants/uploads';
import type { LocaleImage } from '@/common/schemas/image';

/** Stored paths are `YYYY/MM/<32 hex>.<ext>`; these are shaped like the real thing. */
const image = (n: number): LocaleImage => ({
  path: `2026/08/${String(n).repeat(32).slice(0, 32)}.jpg`,
  alt: `Photograph ${n}`,
});

describe('CardPlate', () => {
  it('renders the frame with the placeholder inside it when there is no photograph', () => {
    const { container } = render(<CardPlate image={null} />);
    const frame = container.querySelector('.card__frame');

    // The frame survives — it is what holds the card's 4:3 box and the reveal's clip-path,
    // so the grid's rhythm is identical with and without a picture.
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
