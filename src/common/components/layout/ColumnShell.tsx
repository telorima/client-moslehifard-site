// src/common/components/layout/ColumnShell.tsx
/**
 * The five-column index — the site's front door, rendered on the server.
 *
 * Ported from `legacy/index.html:112`. Structurally it is the same markup, and it has to
 * be: `shell.css` and the shell transition both address `.col[data-id]`, `.col__art`,
 * `.col__title .ch` and `.col__rule` by name.
 *
 * THREE THINGS ARE DIFFERENT, and each of them is the point of the migration:
 *
 *  1. `.col__art` arrives FULL. ~~The generators are pure and server-safe, so the SVG is in
 *     the HTML — no lazy draw on idle, no generator JavaScript in the browser, no layout
 *     shift when a drawing appears.~~ Since prompt 42 it holds the column's own slice of
 *     the front page's photograph (below). `shell.ts`'s `ensureArt` sees a populated host
 *     and does nothing, which is why it no longer imports `draw`.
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
 * ═══ THE PICTURE IS THE PHOTOGRAPH'S OWN SLICE (prompt 42) ═══════════════════════
 * ~~An uploaded index-card picture wins; otherwise the section's shipped banner, and only a
 * section with neither keeps its generated drawing.~~ The front page no longer renders any
 * of the three. A hovered or focused column fades in its own crop of the backdrop's
 * photograph (`public/home/card-<n>.jpg`), drawn by CSS on the empty `.col__card` span,
 * positioned against the viewport so it lands exactly on the pixels the backdrop shows
 * there — see `home.css` and AGENTS.md, prompt 42. The index-card pictures stay stored and
 * editable in the dashboard; only this page stopped showing them.
 */
import Link from 'next/link';
import { NAV } from '@/common/constants/site';
import { localeHref } from '@/common/i18n/navigation';
import type { Dictionary } from '@/common/i18n';
import type { IndexCard } from '@/common/schemas/index-card';
import { GlyphText } from './GlyphText';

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

            {/*
              THE COLUMN'S OWN SLICE OF THE PHOTOGRAPH (prompt 42). `.col__card` is empty:
              `home.css` paints `--card-src` (`home-cards.css`, keyed on `data-i`) on it as a
              viewport-fixed background, so the crop lands on the very pixels the backdrop
              shows behind this column. Decorative: the title link names the section.

              `data-art` / `data-seed` stay on the host. They are `ensureArt`'s fallback
              contract for a surface with no server render (`motion/shell.ts:147`); it finds
              this host non-empty (the span) and does nothing.
            */}
            <div className="col__art" data-art={section.art} data-seed={section.seed}>
              <span className="col__card" aria-hidden="true" />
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
            </h2>
          </section>
        );
      })}
    </nav>
  );
}
