/**
 * The front page's photograph (prompt 41): `public/home/landing-dusk.jpg` (graded since
 * prompt 43), the evening view of
 * the house over the pool, behind the masthead, the five columns and the footer bar.
 *
 * A Server Component, rendered by the INDEX page only (`(site)/page.tsx`), as a sibling of
 * `ColumnShell` — never inside a `.col`. `.col` is `container-type: size` (`route.css`), and
 * size containment makes the column the containing block of a `position: fixed`
 * descendant, so a backdrop inside a column would cover that column and not the viewport.
 * Here its containing block is the viewport: `.stage` is fixed but carries no transform,
 * filter or containment.
 *
 * ─── THE MOCK'S GRADE, AND NO LONGER `unoptimized` (prompt 43) ──────────────────────
 * The file is `landing-dusk.jpg`: `landing.jpg` with the mock's colour grade, fitted per
 * channel by `scripts/grade-landing.mjs` (`npm run home:grade`) against
 * `design/home/landing-idea.jpg`. `landing.jpg` stays the source: replace it, re-run.
 *
 * ~~`unoptimized`, because prompt 42 laid byte-exact crops of the same file over it~~ — the
 * crops are gone (prompt 43), so nothing has to line up with the original pixels and the
 * optimizer serves a resized AVIF/WebP for the viewport (`next.config.ts` `images.formats`).
 *
 * `preload`: it is the page's LCP element at every width, and the index is where every
 * visitor lands. `alt=""`: it is decorative — the five links are the page's content, and
 * the photograph says nothing a screen reader needs.
 *
 * Box and layer are `home.css`: fixed to the viewport, below the title row. When a section
 * opens, `motion/shell.ts` folds it shut onto the rail's line (prompt 43) and the open state
 * hides it, so no photograph is left on a section route.
 */
import Image from 'next/image';

/** Graded from `landing.jpg` by `npm run home:grade` (prompt 43). */
const LANDING_SRC = '/home/landing-dusk.jpg';

export function HomeBackdrop() {
  return (
    <div className="home-backdrop" aria-hidden="true">
      <Image src={LANDING_SRC} alt="" fill sizes="100vw" preload className="home-backdrop__img" />
    </div>
  );
}
