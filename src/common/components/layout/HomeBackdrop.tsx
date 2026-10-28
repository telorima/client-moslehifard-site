/**
 * The front page's photograph (prompt 41) — ONE PER THEME since prompt 44, behind the
 * masthead, the five rows and the footer bar.
 *
 *  - Dark (the `:root` default): `public/home/landing-night.webp`, the owner's night view of
 *    the house over the pool (`landing_night.jpg`, encoded by
 *    `scripts/convert-public-webp.mjs`).
 *  - Light (`html[data-theme='light']`): `public/home/landing.webp`, the evening photograph
 *    exactly as the owner supplied it, with no grade.
 *
 * Both images are in the HTML and `home.css` shows one by `html[data-theme]`, the pattern
 * `Wordmark` uses for its two logo tiles. `data-theme` is written on `<html>` by the theme
 * script before first paint, so neither theme ever shows the other's picture, and the switch
 * swaps them at once with no request: both are already loaded.
 *
 * ~~THE MOCK'S GRADE (prompt 43)~~ — RETIRED IN PROMPT 44: neither theme shows a graded
 * picture, so the graded file, its script and its npm script are gone (AGENTS.md, prompt 43,
 * 43.6, names them; restore them from git history to bring the grade back).
 * ~~`unoptimized`~~ went in prompt 43; the optimizer serves a resized AVIF/WebP per viewport.
 *
 * A Server Component, rendered by the INDEX page only (`(site)/page.tsx`), as a sibling of
 * `ColumnShell` — never inside a `.col`. `.col` is `container-type: size` (`route.css`), and
 * size containment makes the column the containing block of a `position: fixed`
 * descendant, so a backdrop inside a column would cover that column and not the viewport.
 *
 * `preload` on BOTH: the theme is unknown on the server (it lives in `localStorage`), and
 * whichever picture is showing is the page's LCP element, so each must already be on its way.
 * The cost is the hidden one's bytes (AGENTS.md, prompt 44, 44.1). `alt=""`: decorative — the
 * five links are the page's content.
 *
 * The WRAPPER is the element `motion/shell.ts` folds shut onto the rail's line when a section
 * opens; the open state hides it, so no photograph is left on a section route.
 */
import Image from 'next/image';

const NIGHT_SRC = '/home/landing-night.webp';
const DAY_SRC = '/home/landing.webp';

export function HomeBackdrop() {
  return (
    <div className="home-backdrop" aria-hidden="true">
      <Image
        src={NIGHT_SRC}
        alt=""
        fill
        sizes="100vw"
        preload
        className="home-backdrop__img home-backdrop__img--night"
      />
      <Image
        src={DAY_SRC}
        alt=""
        fill
        sizes="100vw"
        preload
        className="home-backdrop__img home-backdrop__img--day"
      />
    </div>
  );
}
