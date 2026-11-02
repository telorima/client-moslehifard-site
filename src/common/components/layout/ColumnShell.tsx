// src/common/components/layout/ColumnShell.tsx
/**
 * The five-column index — the site's front door, rendered on the server.
 *
 * Ported from `legacy/index.html:112`. Structurally it is the same markup, and it has to
 * be: `shell.css` and the shell transition both address `.col[data-id]`, `.col__art`,
 * `.col__title .ch` and `.col__rule` by name (`.col__art` left in prompt 43 and came back
 * in prompt 44).
 *
 * THREE THINGS ARE DIFFERENT, and each of them is the point of the migration:
 *
 *  1. ~~`.col__art` arrives FULL. The generators are pure and server-safe, so the SVG is in
 *     the HTML. Since prompt 42 it holds the column's own slice of the front page's
 *     photograph.~~ ~~RETIRED IN PROMPT 43: there is no `.col__art`; the section's picture
 *     is in the one picture card.~~ SINCE PROMPT 44 `.col__art` arrives FULL again, with the
 *     ~~section's own picture~~ (since prompt 45: a closer crop of the backdrop, below).
 *     `shell.ts` still imports no `draw`.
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
 * ═══ ~~ONE ROW, ONE PICTURE CARD (prompt 43)~~ — RETIRED IN PROMPT 44 ═══════════════
 * ~~Above 860px the five sections were a horizontal row across the photograph, each title
 * followed by a hairline joining it to the next, with one tall picture card at the row's
 * inline end.~~ Both are gone: see the next block and AGENTS.md, prompt 44.
 *
 * ═══ ~~FIVE FULL-WIDTH ROWS, AND THE PICTURE BACK IN ITS OWN ROW (prompt 44)~~ ═══════
 * ~~Above 860px the index was the phone's stacked layout at every width~~ — RETIRED IN
 * PROMPT 45 (next block). What survives from prompt 44 is `.col__art` back in each column,
 * revealed by `shell.css`'s fade with prompt 42's double frame (`.col__art::after`) and one
 * glass sweep (`.col__glass::after`). ~~The picture was the section's upload, else its banner~~
 * — prompt 45 replaced it, below.
 *
 * ═══ THE MOCK'S TITLE ROW OVER FIVE COLUMNS (prompt 45) ═════════════════════════════
 * Above 860px the five columns are side by side again, equal, gutter to gutter (`shell.css`'s
 * own desktop geometry, which the open FLIP was written against). The titles sit on ONE line
 * across them, as in the owner's mock: each at its column's inline start, and followed by
 * `.col__line`, the hairline running to its own column's inline end — so the row reads
 * 01 PROJECTS ——— 02 DESIGN ——— … 05 CONTACT (`home.css`; the last column draws none).
 * A real element rather than a pseudo-element, because the rail motion fades it with its
 * title (`motion/shell.ts`).
 *
 * THE PICTURE IS THE BACKDROP, CLOSER. `.col__art` fills the whole column (no inset) and holds
 * two pictures, one per theme: a portrait crop of that theme's own backdrop, made by
 * `scripts/make-home-hover.mjs` (`public/home/hover/<id>-night.webp` / `<id>-day.webp`).
 * `home.css` shows the night one by default and the day one under the light theme, exactly as
 * it switches the backdrop. ~~The dashboard's index-card picture field no longer reaches the
 * front page — the cards still give the TITLES (`cards`).~~
 *
 * THE UPLOAD WINS AGAIN (2026-11-02, the owner: keep this hover, but let the dashboard change
 * the pictures). A card whose index-card picture is uploaded (`/dashboard/index-cards/<id>`)
 * shows THAT picture instead of the two crops: ONE `.col__photo--upload` image, the same in
 * both themes (it has no theme modifier, so `home.css`'s per-theme `display: none` never
 * matches it). Everything else — the box, `cover`, the fade, the frame, the sweep, the
 * `scale(1.06)` rest — is the class `.col__photo`'s, so the style does not change. Removing
 * the upload in the editor brings the crops back. `hoverPicture` is exported so the editor
 * can preview the crop that shows until then.
 *
 * `.col__glass` is an empty span carrying only the sweep: a pseudo-element of `.col__art`
 * itself is taken by the frame.
 *
 * The pictures are decorative (`alt=""`): the title link names the section, and a screen
 * reader would otherwise read the name twice. The generated drawing does not come back, and
 * neither does `data-art` / `data-seed`: `shell.ts`'s `ensureArt` finds the host already filled
 * (its first child is a picture) and returns before it would read them.
 *
 * `loading="lazy"` + `fetchPriority="low"`: at rest the box is `opacity: 0`, not
 * `display: none`, so the theme's five pictures have layout and arrive after the page's own,
 * while the other theme's five are `display: none` and are never requested until the theme
 * changes. On a phone or a touch tablet `.col__art` is `display: none` (`route.css`) and none
 * is fetched.
 */
import Image from 'next/image';
import Link from 'next/link';
import { NAV } from '@/common/constants/site';
import { localeHref } from '@/common/i18n/navigation';
import type { Dictionary } from '@/common/i18n';
import { mediaUrl } from '@/common/constants/uploads';
import type { IndexCard } from '@/common/schemas/index-card';
import { GlyphText } from './GlyphText';

/**
 * ~~`ROW_IMAGE_SIZES`~~ (prompt 44's full-width rows). The picture's RENDERED width, DERIVED:
 * the box is one column — a fifth of the content width, `0.2 × (100vw − 2 × --stage-x)` =
 * 16.2vw from 992px and 16.8vw below — and as tall as the band between the head and foot rows
 * (78vh from 992px, 85vh below, while the rem floors do not bind). The picture is a 1 : 2.71
 * portrait shown `cover`, so it is as wide as the larger of the column and 0.369 × the band:
 * 16.2vw on a 16 : 9 window, 18vw on 16 : 10 (1440 × 900: 0.369 × 702 = 259px), and up to
 * ~25vw on a tall window below 992px (900 × 700: 0.369 × 595 = 220px). Rounded up. Every
 * file is narrower than the smallest candidate this asks for (159–170px, the crop's own
 * size), so the hint only chooses how small a copy is fetched. Below 861px the box is
 * `display: none` and nothing is fetched.
 */
const COLUMN_IMAGE_SIZES = '(max-width: 991px) 25vw, 18vw';

/**
 * The two themes' built-in pictures, one per section (`scripts/make-home-hover.mjs`) — shown
 * while the section's index card has no uploaded picture.
 */
export const hoverPicture = (id: string, theme: 'night' | 'day') =>
  `/home/hover/${id}-${theme}.webp`;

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
        const upload = card?.image;

        return (
          <section className="col" key={section.id} data-id={section.id} data-i={i}>
            <i className="col__rule" />

            {/*
              THE PICTURE (prompt 45): inside `.col__art`, which is `position: absolute;
              overflow: hidden` (`shell.css`) and, above 860px at rest, the whole column
              (`home.css` lifts `route.css`'s 5% inset). One picture per theme; `home.css`
              shows one, covers the box with it and draws the frame and the sweep;
              `route.css` rests it at `scale(1.06)` and relaxes it under the pointer.
              An uploaded index-card picture replaces both, in both themes (header).
            */}
            <div className="col__art">
              {upload ? (
                <Image
                  src={mediaUrl(upload.path)}
                  alt=""
                  fill
                  sizes={COLUMN_IMAGE_SIZES}
                  loading="lazy"
                  fetchPriority="low"
                  className="col__photo col__photo--upload"
                />
              ) : (
                (['night', 'day'] as const).map(theme => (
                  <Image
                    key={theme}
                    src={hoverPicture(section.id, theme)}
                    alt=""
                    fill
                    sizes={COLUMN_IMAGE_SIZES}
                    loading="lazy"
                    fetchPriority="low"
                    className={`col__photo col__photo--${theme}`}
                  />
                ))
              )}
              <span className="col__glass" aria-hidden="true" />
            </div>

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
              {/* The hairline to the column's inline end (prompt 45, as prompt 43's). */}
              <i className="col__line" aria-hidden="true" />
            </h2>
          </section>
        );
      })}
    </nav>
  );
}
