// src/common/components/lightbox/LightboxSide.tsx
'use client';
/**
 * The viewer's sidebar at ≥1280px: an icon rail at the far inline start, and beside it
 * either the record's title, facts and description or a grid of every photograph, with the
 * photograph contained in the rest (prompt 19, pargar's detail layout).
 *
 * ═══ WHERE IT RENDERS ═════════════════════════════════════════════════════════════
 * Through the library's `render.controls`, which renders arbitrary children inside its
 * portal, in the carousel's container. So it is inside the dialog: in its focus handling,
 * its Escape, its fade, and it closes with it. The carousel is narrowed by
 * `padding-inline-start` on `.yarl__container` (`route.css`); the library measures its
 * container's content box, so every slide is contained in what is left, exactly as
 * pargar's stage is. Below 80rem this is `display: none` and the padding is 0: a CSS media
 * query, not `matchMedia`, so there is no hydration mismatch and nothing flashes on open.
 *
 * ═══ THE RAIL ═════════════════════════════════════════════════════════════════════
 * Pargar's `.controler-icons-holder`, less its share icon (the owner does not want one):
 * Details, then All photographs, each an icon button with `aria-pressed`, a label from the
 * catalogs and `aria-controls` on the panel it swaps. The view is held by the group and is
 * back on Details every time the viewer opens.
 *
 * SINCE PROMPT 33 the rail also holds, under a hairline, the masthead's two switches —
 * `ThemeSwitch` and `LanguageSwitch`, the components themselves, sized for the rail with a
 * class, and since prompt 37 on their `plain` surface: bare, like the rail's icons. Their
 * words arrive in `labels` (a client leaf reads no catalog); a surface that passes none (the
 * dashboard) gets neither switch. The theme switch re-colours the open viewer in place,
 * since everything here reads tokens. The language switch is a navigation to the same
 * record in the other locale: the `[locale]` layout and the group in it are replaced, so the
 * viewer goes with them.
 *
 * ═══ THE PANEL STARTS WITH THE PAGE'S BACK LINK (prompt 33) ═══════════════════════
 * `BackLink` itself, with the page's own href and words, above the details or the grid.
 * Pressing it closes the viewer — see `followBack` in `LightboxGroup` for why that is not
 * left to the navigation.
 *
 * ═══ THE LOGO IN THE TOP BAND (prompt 37) ═════════════════════════════════════════
 * The text column was a 138px-tall empty band (`--head-h`) above the back link. It now
 * opens with a brand row as tall as the viewer's header row (`--lbx-head`), holding the
 * masthead's `Wordmark` — the logo tile in both inks and the name — so the logo, the counter
 * and the fullscreen button share one line, and the back link starts one step under it.
 * The row is OUTSIDE the panel keyed on the view: switching Details ↔ All photographs
 * remounts the panel, never the logo, and the logo does not scroll away with the facts.
 * Without `labels.brand` (the dashboard) there is no row. Pressing it closes the viewer and
 * goes home (`followHome`). It is not `.wordmark` and has no `id="home"`: those are the
 * masthead's, and the motion code finds them by that name (see `Wordmark`).
 *
 * ═══ WHAT IT MUST NOT PASS TO THE CAROUSEL ═════════════════════════════════════════
 * The container listens for pointer, wheel and key events (its "sensors") to swipe, zoom
 * and navigate. Two of those must not fire from the sidebar:
 *  - POINTER DOWN is stopped here (a React handler, like the sensors), or selecting a line
 *    of the description would drag the carousel to the next photograph.
 *  - WHEEL is stopped NATIVELY, on this element. With `scrollToZoom` the container's own
 *    native listener calls `preventDefault()` on every vertical wheel, so the sidebar could
 *    never scroll; and the Zoom plugin would zoom the photograph under a wheel over the
 *    text. A native listener here runs first and ends the event's trip at the sidebar.
 * KEYS ARE NOT STOPPED: Escape closes and the arrow keys step through the set from inside
 * the sidebar too, as they do from the toolbar.
 */
import { use, useCallback, useId, type PointerEvent } from 'react';
import { BackLink } from '../collection/BackLink';
import { LanguageSwitch } from '../layout/LanguageSwitch';
import { ThemeSwitch } from '../layout/ThemeSwitch';
import { Wordmark } from '../layout/Wordmark';
import { DetailsIcon, GridIcon } from '@/common/icons/outline';
import { LightboxGrid } from './LightboxGrid';
import { LightboxSideContext } from './side-context';

function stopPropagation(event: Event | PointerEvent) {
  event.stopPropagation();
}

export function LightboxSide() {
  const side = use(LightboxSideContext);
  const panel = useId();

  const holdWheel = useCallback((node: HTMLDivElement | null) => {
    if (!node) return;
    node.addEventListener('wheel', stopPropagation, { passive: true });
    return () => node.removeEventListener('wheel', stopPropagation);
  }, []);

  if (!side?.aside) return null;
  const { aside, view, setView, labels, followBack, followHome } = side;
  const { theme, languages, brand } = labels;

  return (
    <div ref={holdWheel} className="lbx-side" onPointerDown={stopPropagation}>
      <div className="lbx-rail">
        <button
          type="button"
          className="lbx-rail__btn"
          aria-label={labels.details}
          aria-pressed={view === 'details'}
          aria-controls={panel}
          onClick={() => setView('details')}
        >
          <DetailsIcon />
        </button>
        <button
          type="button"
          className="lbx-rail__btn"
          aria-label={labels.allPhotos}
          aria-pressed={view === 'grid'}
          aria-controls={panel}
          onClick={() => setView('grid')}
        >
          <GridIcon />
        </button>
        {(theme || languages) && (
          <>
            <span className="lbx-rail__rule" aria-hidden="true" />
            {theme && (
              <ThemeSwitch
                label={theme.label}
                labels={{ toLight: theme.toLight, toDark: theme.toDark }}
                className="lbx-rail__switch"
                surface="plain"
              />
            )}
            {languages && (
              <LanguageSwitch
                current={languages.current}
                names={languages.names}
                className="lbx-rail__switch"
                surface="plain"
              />
            )}
          </>
        )}
      </div>
      <div className="lbx-side__col">
        {brand && (
          <div className="lbx-brand">
            <Wordmark
              className="lbx-brand__link"
              href={brand.href}
              name={brand.name}
              label={brand.label}
              onClick={followHome}
            />
          </div>
        )}
        {/* Keyed on the view, so the panel's scroll starts at the top in each. */}
        <section
          key={view}
          id={panel}
          className="lbx-aside"
          aria-label={view === 'grid' ? labels.allPhotos : aside.title}
        >
          <BackLink href={aside.back.href} label={aside.back.label} onClick={followBack} />
          {view === 'grid' ? <LightboxGrid /> : aside.content}
        </section>
      </div>
    </div>
  );
}
