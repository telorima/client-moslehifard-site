// src/common/components/layout/ColumnShell.tsx
/**
 * The five-column index — the site's front door, rendered on the server.
 *
 * Ported from `legacy/index.html:112`. Structurally it is the same markup, and it has to
 * be: `shell.css` and the shell transition both address `.col[data-id]`, ~~`.col__art`,~~
 * `.col__title .ch` and `.col__rule` by name (`.col__art` left in prompt 43).
 *
 * THREE THINGS ARE DIFFERENT, and each of them is the point of the migration:
 *
 *  1. ~~`.col__art` arrives FULL. The generators are pure and server-safe, so the SVG is in
 *     the HTML. Since prompt 42 it holds the column's own slice of the front page's
 *     photograph.~~ RETIRED IN PROMPT 43: there is no `.col__art`; the section's picture
 *     is in the one `.home-card` (below). `shell.ts` still imports no `draw`.
 *  2. The titles are `<Link>`s to REAL ROUTES, not `href="#projects"` plus a hash handler.
 *     Middle-click, open-in-new-tab, prefetch and a crawler all work, and with JavaScript
 *     disabled the whole index is navigable.
 *  3. The `.panel` div is gone. A section is a route now, not a state of this page.
 *
 * The `.ch` spans are emitted here rather than written in by a script after boot.
 *
 * NO CAPTION, NO VIGNETTE, ~~NO NUMERAL~~ (prompt 20). The description line and the
 * darkening scrim over the artwork ~~and the 01–05 numeral~~ are ~~all~~ gone at the owner's
 * request~~: a column shows its title and its artwork, nothing else~~ (the numeral came back
 * in prompt 41, below). `cap.<id>` stays in both catalogs —
 * it is still every page's meta description (`[locale]/layout.tsx`, the four section
 * pages) — but nothing on the front page reads it any more.
 *
 * THE NUMERAL IS BACK (prompt 41), a bounded reversal of prompt 20 at the owner's request:
 * the front page now sits on a photograph and follows the owner's mock
 * (`design/home/landing-idea.jpg`), which sets 01–05 above each title. It is a NEW element,
 * `.col__num`, not the old `.col__idx` (whose `shell.css` rule still places it at the
 * column's top centre), inside the `<h2>` so it is positioned from the title's own box, and
 * `aria-hidden`: the link's accessible name stays the title alone. Persian digits on `/fa`
 * through `num()`. Hidden while a section is open (`home.css`).
 *
 * NO CURSOR LABEL (prompt 16). The column links used to carry `data-cursor="Open"`, which
 * `motion/cursor.ts` printed beside the ring on hover. It is removed at the site owner's
 * request: the ring still magnetises to `.col__hit` and grows over it, it just says
 * nothing. `ui.open` left both catalogs with it — this was its only render. The grid cards'
 * "View" label went the same way on 2026-09-20, so no cursor anywhere prints a word now;
 * `ui.view` is likewise left in both catalogs.
 *
 * ═══ THE WORDS ~~AND THE PICTURE~~ ARE EDITABLE NOW (prompt 13) ═══════════════════
 * `cards` arrives as a PROP, read by the page from `listIndexCards`. This component does
 * not call the service itself: `app/` is composition and the page already owns the locale,
 * so a read here would be a second place that decides which language the front page is in.
 *
 * The title degrades to the dictionary: a card with an empty title renders
 * `t(section.labelKey)` — the word these columns have always shown — so the front page is
 * correct before anybody has opened the editor, and stays correct if a row goes missing.
 * `section.captionKey` is no longer read here (prompt 20 removed the caption line), but the
 * catalog key itself is not dead copy: `cap.<id>` is still every page's meta description.
 * See `common/constants/site.ts`.
 *
 * ═══ ~~THE PICTURE IS THE PHOTOGRAPH'S OWN SLICE (prompt 42)~~ — RETIRED IN PROMPT 43 ═══
 * ~~A hovered or focused column fades in its own crop of the backdrop's photograph,
 * drawn by CSS on the empty `.col__card` span.~~ Prompt 43 replaced the slice, the lift and
 * the sweep with the mock's own arrangement: ONE ROW of titles and ONE picture card.
 *
 * ═══ ONE ROW, ONE PICTURE CARD (prompt 43) ════════════════════════════════════════
 * Above 860px the five sections are a horizontal row across the photograph (`home.css`);
 * each title is followed by `.col__line`, the hairline joining it to the next. A real
 * element rather than a pseudo-element, because the rail motion (`motion/shell.ts`) retracts
 * and draws it with WAAPI.
 *
 * `.home-card` is the mock's tall picture card at the row's inline end: one figure per
 * section, in NAV order, and the lit column's figure is the visible one (`home.css`, by
 * `:has()`; no fade, no transition). The picture is the section's OWN — the index-card cover
 * the owner uploaded in `/dashboard/index-cards`, else the shipped banner — chosen exactly as
 * prompt 13 chose it for the column. Each figure also holds the picture's mirrored second
 * copy below the waterline: the same `src` and `sizes`, so the same URL and no second
 * download. The card is `aria-hidden` and decorative: the title link is the one accessible
 * route to a section, and `alt=""` keeps a screen reader from reading the name twice.
 *
 * `.col__art` is gone with the slice: `shell.ts`'s `ensureArt` finds no host and returns, and
 * `drawArt` is never passed, so no `data-art` / `data-seed` is needed any more.
 */
import Image from 'next/image';
import Link from 'next/link';
import { NAV } from '@/common/constants/site';
import { mediaUrl } from '@/common/constants/uploads';
import { localeHref } from '@/common/i18n/navigation';
import type { Dictionary } from '@/common/i18n';
import type { IndexCard } from '@/common/schemas/index-card';
import { GlyphText } from './GlyphText';

/**
 * The card's rendered width, DERIVED, not guessed: `--home-card-w` in `globals.css` is
 * `min(<from the row's height>, 12.58vw)`, so it never exceeds 12.58vw — rounded up. Below
 * 861px the card is `display: none`, so nothing is fetched there and this hint is moot.
 */
const CARD_IMAGE_SIZES = '13vw';

export interface ColumnShellProps {
  dictionary: Dictionary;
  /** The five cards, in NAV order — `listIndexCards(locale)`. */
  cards: readonly IndexCard[];
}

export function ColumnShell({ dictionary, cards }: ColumnShellProps) {
  const { t, num, locale } = dictionary;
  const bySection = new Map(cards.map(card => [card.sectionId, card]));

  return (
    <nav className="cols" id="cols" aria-label={t('ui.sections')}>
      {NAV.map((section, i) => {
        const card = bySection.get(section.id);
        const title = card?.title.trim() ? card.title : t(section.labelKey);

        return (
          <section className="col" key={section.id} data-id={section.id} data-i={i}>
            <i className="col__rule" />

            <h2 className="col__title">
              {/* Decorative: the heading's name is the title (prompt 41). */}
              <span className="col__num" aria-hidden="true">
                {num(String(i + 1).padStart(2, '0'))}
              </span>
              {/*
                `prefetch` in FULL: projects, design and media read `searchParams`, so they
                are dynamic routes, and the default prefetch only reaches their
                `loading.tsx`. The click then showed the skeleton for ~300ms after the
                column transition had already landed. A full prefetch has the rendered
                list in the router cache before the pointer goes down.
              */}
              <Link
                className="col__hit"
                href={localeHref(locale, section.path)}
                data-open={section.id}
                prefetch
              >
                <GlyphText>{title}</GlyphText>
              </Link>
              {/* The hairline to the next title (prompt 43). Decorative. */}
              <i className="col__line" aria-hidden="true" />
            </h2>
          </section>
        );
      })}

      {/*
        THE PICTURE CARD (prompt 43). Hidden at rest; the lit column's figure shows in the
        same frame, instantly (`home.css`). `loading="lazy"` + `fetchPriority="low"`: the
        card is `visibility: hidden`, not `display: none`, so the pictures have layout and
        arrive quietly after the page has loaded — never on a phone or a touch tablet, where
        the card is `display: none`.
      */}
      <div className="home-card" aria-hidden="true">
        {NAV.map((section, i) => {
          const image = bySection.get(section.id)?.image ?? null;
          const src = image ? mediaUrl(image.path) : (section.banner ?? null);
          return (
            <figure className="home-card__pic" data-i={i} key={section.id}>
              {src ? (
                <>
                  <span className="home-card__img">
                    <Image
                      src={src}
                      alt=""
                      fill
                      sizes={CARD_IMAGE_SIZES}
                      loading="lazy"
                      fetchPriority="low"
                    />
                  </span>
                  <span className="home-card__refl">
                    <span className="home-card__mirror">
                      <Image
                        src={src}
                        alt=""
                        fill
                        sizes={CARD_IMAGE_SIZES}
                        loading="lazy"
                        fetchPriority="low"
                      />
                    </span>
                  </span>
                </>
              ) : null}
            </figure>
          );
        })}
      </div>
    </nav>
  );
}
