/**
 * The front page's photograph (prompt 41) — ONE PER THEME since prompt 44, behind the
 * masthead, the five rows and the footer bar — UPLOADABLE since prompt 46.
 *
 *  - Dark (the `:root` default): the night picture uploaded under "Front page background"
 *    on `/dashboard/index-cards`, else `public/home/landing-night.webp`, the owner's night
 *    view of the house over the pool (`landing_night.jpg`, encoded by
 *    `scripts/convert-public-webp.mjs`).
 *  - Light (`html[data-theme='light']`): the uploaded day picture, else
 *    `public/home/landing.webp`, the evening photograph exactly as the owner supplied it.
 *
 * The source is chosen PER THEME (`backdropSources`): an upload for one theme and none for
 * the other shows the upload in one and the shipped file in the other. With no upload at all
 * the HTML is exactly what it was before prompt 46. The index page reads the stored paths
 * (`getHomeBackdrop`) and passes the two srcs in; this component reads nothing.
 *
 * Both images are in the HTML and `home.css` shows one by `html[data-theme]`, the pattern
 * `Wordmark` uses for its two logo tiles. `data-theme` is written on `<html>` by the theme
 * script before first paint, so neither theme ever shows the other's picture, and the switch
 * swaps them at once with no request: both are already loaded.
 *
 * ~~THE MOCK'S GRADE (prompt 43)~~ — RETIRED IN PROMPT 44: neither theme shows a graded
 * picture, so the graded file, its script and its npm script are gone (AGENTS.md, prompt 43,
 * 43.6, names them; restore them from git history to bring the grade back).
 * ~~`unoptimized`~~ went in prompt 43; the optimizer serves a resized AVIF/WebP per viewport,
 * of an upload (`/api/media/…`, same origin) as of a shipped file.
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
 *
 * The five hover pictures in `public/home/hover/` are crops of the SHIPPED files (prompt 45,
 * 45.3); they do not follow an upload.
 */
import Image from 'next/image';
import { mediaUrl } from '@/common/constants/uploads';
import type { HomeBackdropImages } from '@/common/schemas/home-backdrop';

/** The shipped night photograph, shown in the dark theme while no night picture is uploaded. */
export const SHIPPED_NIGHT_SRC = '/home/landing-night.webp';
/** The shipped day photograph, shown in the light theme while no day picture is uploaded. */
export const SHIPPED_DAY_SRC = '/home/landing.webp';

export interface HomeBackdropSources {
  nightSrc: string;
  daySrc: string;
}

/** Each theme on its own: its upload served through `/api/media`, else its shipped file. */
export function backdropSources(backdrop: HomeBackdropImages): HomeBackdropSources {
  return {
    nightSrc: backdrop.nightImage ? mediaUrl(backdrop.nightImage) : SHIPPED_NIGHT_SRC,
    daySrc: backdrop.dayImage ? mediaUrl(backdrop.dayImage) : SHIPPED_DAY_SRC,
  };
}

export function HomeBackdrop({ nightSrc, daySrc }: HomeBackdropSources) {
  return (
    <div className="home-backdrop" aria-hidden="true">
      <Image
        src={nightSrc}
        alt=""
        fill
        sizes="100vw"
        preload
        className="home-backdrop__img home-backdrop__img--night"
      />
      <Image
        src={daySrc}
        alt=""
        fill
        sizes="100vw"
        preload
        className="home-backdrop__img home-backdrop__img--day"
      />
    </div>
  );
}
