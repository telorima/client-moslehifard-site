/**
 * The front page's photograph (prompt 41): `public/home/landing.jpg`, the evening view of
 * the house over the pool, behind the masthead, the five columns and the footer bar.
 *
 * A Server Component, rendered by the INDEX page only (`(site)/page.tsx`), as a sibling of
 * `ColumnShell` — never inside a `.col`. `.col` is `container-type: size` (`route.css`), and
 * size containment makes the column the containing block of a `position: fixed`
 * descendant, so a backdrop inside a column would cover that column and not the viewport.
 * Here its containing block is the viewport: `.stage` is fixed but carries no transform,
 * filter or containment.
 *
 * ─── WHY `unoptimized` ────────────────────────────────────────────────────────────
 * Prompt 42 lays five byte-exact crops of this same file (`public/home/card-<n>.jpg`, cut by
 * `scripts/cut-home-cards.mjs`) over it, one per column, at the same scale and offset. That
 * only lines up if the backdrop is the ORIGINAL pixels scaled by the browser: an optimizer
 * re-encode at another width would be a different picture from the crops, resampled and
 * re-compressed, and the seam would show. So the file is served as it is.
 *
 * `preload`: it is the page's LCP element at every width, and the index is where every
 * visitor lands. `alt=""`: it is decorative — the five links are the page's content, and
 * the photograph says nothing a screen reader needs.
 *
 * Box, layer and fade are `home.css`: fixed to the
 * viewport, below the column art, and faded out under `.stage.is-open`, so the column
 * transition runs on the page ground exactly as before and no photograph is left on a
 * section route.
 */
import Image from 'next/image';

/** Replace the file and re-run `npm run home:cards`: the crops are cut from it. */
const LANDING_SRC = '/home/landing.jpg';

export function HomeBackdrop() {
  return (
    <div className="home-backdrop" aria-hidden="true">
      <Image
        src={LANDING_SRC}
        alt=""
        fill
        sizes="100vw"
        unoptimized
        preload
        className="home-backdrop__img"
      />
    </div>
  );
}
