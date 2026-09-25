// src/common/components/lightbox/LightboxGrid.tsx
'use client';
/**
 * Every photograph of the record as a grid, in the viewer's sidebar (prompt 19, pargar's
 * "thumbs" view). Pressing one shows it in the carousel beside the grid, which stays
 * visible (decision ii).
 *
 * ═══ THE THUMBNAILS ARE THE SLIDES' OWN, NEVER THE ORIGINALS ═══════════════════════
 * Each cell shows the `thumbnail` its slide already carries: the optimizer's 192w copy
 * (`slides.ts`), the same URL the strip uses below 1280px. The originals run to 9449 px;
 * decoding a screenful of them at once is the crash of AGENTS.md 16.2. So this renders a
 * plain `<img>` of a URL that is ALREADY an optimizer URL, rather than a `next/image` that
 * would optimize the optimizer's output. `loading="lazy"`: a record of forty photographs
 * fetches the rows in view.
 *
 * Each cell is a real `<button>`, named "3 of 12" (the numbers joined by the counter's own
 * word, since the catalogs may not hold `{…}` templates), with `aria-current` on the
 * photograph the carousel is showing.
 */
import { use } from 'react';
import { LightboxSideContext } from './side-context';

export function LightboxGrid() {
  const side = use(LightboxSideContext);
  if (!side) return null;
  const { slides, index, show, labels } = side;

  return (
    <div className="lbx-grid">
      {slides.map((slide, i) => (
        <button
          // A slide has no identity of its own but its place in this snapshot, which does
          // not change while the viewer is open.
          key={i}
          type="button"
          className="lbx-grid__cell"
          aria-label={`${i + 1} ${labels.of} ${slides.length}`}
          aria-current={i === index ? 'true' : undefined}
          onClick={() => show(i)}
        >
          {slide.thumbnail && (
            // eslint-disable-next-line @next/next/no-img-element -- already an optimizer URL (slides.ts)
            <img src={slide.thumbnail} alt="" loading="lazy" decoding="async" />
          )}
        </button>
      ))}
    </div>
  );
}
