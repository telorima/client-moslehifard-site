// src/common/lib/motion/shell.ts
/**
 * The shell: five columns, and the transition that promotes one of them to
 * the full stage.
 *
 * The reference site animated `top`, `left`, `width`, `height` and
 * `letter-spacing` on every frame of this move. Here the layout change is
 * instantaneous — CSS puts everything in its final place the moment a class
 * flips — and what the eye follows is a FLIP played back per glyph. Nothing
 * but transform and opacity is ever animated.
 *
 * The sequence, on open — ~~the vertical wipe across five columns~~ the RAIL since prompt 43,
 * because the index is one horizontal row of titles now, not five columns:
 *
 *    0ms   the picture card hides; the rail stands up on the row's line from the active
 *          title's centre; the hairlines retract toward the active title and the sibling
 *          titles fade and drift toward it, so the row folds into the chosen word
 *  140ms   the photograph starts to fold shut onto the rail's line (a clip-path lid)
 *  140ms   LAYOUT SWAP + per-glyph FLIP + mark redistribution (unchanged — the header
 *          used to say 300ms; the code has always waited 140)
 *  240ms   the rail rises with the flying title to the head row's bottom edge…
 *  800ms   …and lies down toward the inline start, where the title lands
 *          then the route commits (`onChange`), exactly when it did before
 *
 * Ported from `legacy/js/ui/shell.js`. No 'use client' here — see anim.ts.
 *
 * WHAT CHANGED, and only this: the four things the static site imported
 * directly — the panel mounter, the i18n dictionary, the nav data and the
 * drawing generator — are now INJECTED through `createShell`'s options instead
 * of imported. Two reasons, both structural rather than stylistic:
 *
 *   - Panels, routing and the i18n dictionary are prompt 4's and prompt 5's,
 *     and this module has to compile and be testable before either exists.
 *   - Importing `draw` here would defeat the entire point of the art layer.
 *     This file ends up inside a 'use client' boundary, so an import of the
 *     generators would pull ~52KB of them back into the browser bundle for
 *     drawings the server has already rendered into the HTML.
 *
 * The transition itself — every duration, every stagger step, every class
 * flip, the queue, the FLIP — is unchanged.
 */
import { animate, stagger, flip, wait, EASE, reduced, round, type TrackedAnimation } from './anim';
import { canSplitGlyphs } from './glyphs';
import { markTargets } from './marks';
import type { CursorHandle } from './cursor';

const esc = (s: string): string =>
  String(s).replace(
    /[&<>"]/g,
    c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c] ?? c,
  );

const OPEN_MS = 900;
const GLYPH_STEP = 18;
/** The row folds into the chosen word in the time before the swap (prompt 43). */
const ROW_FOLD_MS = 140;
const ROW_FOLD_STEP = 10;
/** How far a sibling title drifts toward the chosen one while it fades. */
const ROW_DRIFT = 6;

/** One column's nav entry, already localised by the caller. */
export interface ShellNavItem {
  id: string;
  label: string;
  caption: string;
}

export interface ShellOptions {
  /** Told after every settled open/close, so the caller can write history. */
  onChange?: (state: { id: string | null; push: boolean }) => void;
  cursor?: CursorHandle | null;
  /** The `aria-live` region that announces a section change. */
  live?: HTMLElement | null;

  /** Mount a section's content into its panel. Prompt 4 supplies this. */
  mountPanel: (id: string, panel: HTMLElement) => Promise<void> | void;
  unmountPanel: (panel: HTMLElement) => Promise<void> | void;

  /** The five nav entries, localised. Re-read on `relang()`. */
  nav: () => readonly ShellNavItem[];
  /** UI string lookup, e.g. `t('ui.escToClose')`. */
  t: (key: string) => string;
  /** True in Persian — mirrors the mark stepper. */
  isRTL: () => boolean;

  /**
   * OPTIONAL client-side drawing. Leave it unset — the normal path — and the
   * server-rendered SVG already in `.col__art` is used as-is, which is why no
   * generator code reaches the browser. Supply it only for a surface that
   * genuinely has no server render to inherit.
   */
  drawArt?: (kind: string, seed: string, ratio: number) => string;
}

export interface ShellApi {
  open: (id: string, opts?: { push?: boolean }) => void;
  close: (opts?: { push?: boolean }) => void;
  warmArt: () => void;
  relang: () => Promise<void>;
  /**
   * Release every listener and observer this shell installed.
   *
   * ADDED IN PROMPT 4, and it is not optional there. On the static site the shell was
   * created once and lived exactly as long as the document, so there was nothing to
   * release and no code path that could have called this. With real routes the shell is a
   * React component that MOUNTS AND UNMOUNTS: leaving the home page and coming back
   * through the browser's Back button constructs a second one. Without this, each round
   * trip leaves another `keydown` handler bound to `window` — so after three visits, one
   * press of Escape runs three transitions on three detached DOM trees, and the shell that
   * is actually on screen is not necessarily the one that answers.
   */
  destroy: () => void;
  readonly openId: string | null;
  readonly busy: boolean;
}

export function createShell(options: ShellOptions): ShellApi {
  const { onChange, cursor, live, mountPanel, unmountPanel, nav, t, isRTL, drawArt } = options;

  const stageEl = document.getElementById('stage');
  const colsWrapEl = document.getElementById('cols');
  const wipeEl = document.getElementById('wipe');
  const marks = [...document.querySelectorAll<HTMLElement>('.mark')];
  const home = document.getElementById('home');
  const hint = document.getElementById('hint');

  if (!stageEl || !colsWrapEl || !wipeEl) {
    throw new Error('createShell: #stage, #cols and #wipe must all be in the document');
  }
  // Re-bound after the guard: the transition functions below are hoisted
  // declarations, and TypeScript will not carry a null-narrowing into a body
  // that could in principle run before the check.
  const stage: HTMLElement = stageEl;
  const colsWrap: HTMLElement = colsWrapEl;
  const wipe: HTMLElement = wipeEl;

  const cols = [...colsWrap.querySelectorAll<HTMLElement>('.col')];
  const byId = new Map(cols.map(c => [c.dataset.id ?? '', c]));

  let openId: string | null = null;
  let busy = false;

  /* ======================================================================
     column artwork

     On the static site this was generated here, lazily, off the critical
     path. It is now rendered by a Server Component into the HTML, so the
     normal path has nothing to do: the SVG is already in the box, in the
     cached markup, with no hydration and no layout shift. The lazy path is
     kept for a caller that injects `drawArt` and has no server render.
     ====================================================================== */
  const drawn = new WeakSet<Element>();

  function ensureArt(col: HTMLElement): void {
    const host = col.querySelector<HTMLElement>('.col__art');
    if (!host || drawn.has(host)) return;
    drawn.add(host);
    if (!drawArt || host.firstElementChild) return; // server already drew it
    const { art, seed } = host.dataset;
    if (!art || !seed) return;
    /* A resting column is roughly 1:2.5. Authoring the drawing at 1:1.4 and
       letting the SVG `slice` fit crop the sides gives a vertical detail of a
       correctly-proportioned drawing; authoring it at the column's own ratio
       would stretch the geometry instead. */
    host.innerHTML = drawArt(art, seed, 1.4);
  }

  function warmArt(): void {
    const run = (): void => cols.forEach(ensureArt);
    if ('requestIdleCallback' in window) requestIdleCallback(run, { timeout: 1800 });
    else setTimeout(run, 600);
  }

  /* ======================================================================
     titles

     The FLIP target is always `.ch`. In English that is one box per letter,
     which is what lets the tracking collapse ride on transforms. In Persian
     it is a single box holding the whole word: Arabic-script letters join,
     and splitting them into separate inline boxes destroys the shaping and
     renders the word as disconnected presentation forms. Same animation,
     same code path, one box instead of eight.
     ====================================================================== */
  function setTitles(): void {
    const items = new Map(nav().map(x => [x.id, x]));
    for (const col of cols) {
      const item = items.get(col.dataset.id ?? '');
      if (!item) continue;

      const hit = col.querySelector<HTMLElement>('.col__hit');
      if (hit) {
        hit.innerHTML = canSplitGlyphs(item.label)
          ? [...item.label]
              .map(c =>
                c === ' '
                  ? '<span class="ch ch--space"> </span>'
                  : `<span class="ch">${esc(c)}</span>`,
              )
              .join('')
          : `<span class="ch">${esc(item.label)}</span>`;
      }
    }
  }

  /* ======================================================================
     hover
     ====================================================================== */
  /* Hover is a class, not an animation. The artwork's opacity is a piece of
     state CSS should own — driving it from script would pin a value that the
     open/close rules then have to fight.

     ONE LIT COLUMN (prompt 43). The index shows ONE picture card for whichever title is
     lit, so `is-hover` is now held by exactly one column: the pointer's, or — when the
     pointer is on nothing — the keyboard-focused one's. `home.css` picks the card's
     picture from it. `is-focus` is still the focus's own class. */
  let lit: HTMLElement | null = null;

  function light(col: HTMLElement | null): void {
    for (const c of cols) {
      if (c === col) continue;
      c.classList.remove('is-hover');
      setRule(c, false);
    }
    if (col) {
      col.classList.add('is-hover');
      setRule(col, true); // neighbouring rules brighten (the phone's stacked rows)
    }
    lit = col;
  }

  function hoverIn(col: HTMLElement): void {
    if (openId || busy) return;
    ensureArt(col);
    light(col);
  }

  /** The pointer left `col`: hand the light to the focused column, if any, else to none. */
  function hoverOut(col: HTMLElement): void {
    if (openId || busy) return;
    if (lit && lit !== col) return; // another column already took it
    light(cols.find(c => c.classList.contains('is-focus')) ?? null);
  }

  function setRule(col: HTMLElement, on: boolean): void {
    const own = col.querySelector<HTMLElement>('.col__rule');
    const next = col.nextElementSibling?.querySelector<HTMLElement>('.col__rule');
    for (const r of [own, next]) {
      if (r) r.style.background = on ? 'var(--rule-md)' : '';
    }
  }

  /* ======================================================================
     the rail (prompt 43)

     ~~The wipe: a single vertical hairline that stood up at a column's edge,
     swept across the five columns and lay back down.~~ The same `#wipe` element,
     restyled by `home.css` as a HORIZONTAL rail between the gutters, living on the
     title row. It is decoration only — the transition underneath is correct
     without it — so it never runs under reduced motion or in a hidden document,
     and every path ends with no inline value left on it.

     Everything here animates transform, opacity and clip-path, and nothing else.
     Each step sets the step's END value inline before it starts: the running
     animation hides it, and when the animation ends the element simply stays
     where it landed instead of flashing back to the CSS rest for a frame.
     ====================================================================== */
  /** Every animation the rail motion starts, so `destroy()` can cancel a fold in flight. */
  const motion: Animation[] = [];
  const track = (a: TrackedAnimation | null): TrackedAnimation | null => {
    if (a) motion.push(a);
    return a;
  };
  /** Cancel what the last open left behind (its forwards fills) before anything new runs. */
  function stopMotion(): void {
    for (const animation of motion) animation.cancel();
    motion.length = 0;
  }
  const railAt = (y: number, s: number): string =>
    `translate3d(0,${round(y)}px,0) scaleX(${round(s, 10000)})`;

  /** The y of a column's line — its hairline's centre on the row, else its title's. */
  function rowLineY(col: HTMLElement): number {
    const line = col.querySelector<HTMLElement>('.col__line');
    const lr = line?.getBoundingClientRect();
    if (lr && lr.width > 0) return lr.top + lr.height / 2;
    const hit = (col.querySelector<HTMLElement>('.col__hit') ?? col).getBoundingClientRect();
    return hit.top + hit.height / 2;
  }

  /** The active title's centre x, in the rail's own box (for `transform-origin`). */
  function railOriginX(col: HTMLElement): number {
    const hit = (col.querySelector<HTMLElement>('.col__hit') ?? col).getBoundingClientRect();
    // `offsetLeft`/`offsetWidth` are layout, not the transformed box: at rest the rail is
    // `scaleX(0)`, whose bounding box has no width.
    const left = wipe.offsetLeft;
    const width = wipe.offsetWidth;
    return Math.min(width, Math.max(0, hit.left + hit.width / 2 - left));
  }

  const motionless = (): boolean => reduced() || document.hidden;

  /**
   * Await one step of the rail, and stop if the shell was destroyed meanwhile: a navigation
   * can tear the shell down mid-flight, and a step that carried on would write its inline
   * values onto an index `destroy()` has just cleaned (the `finally` clears them again).
   */
  let alive = true;
  async function step(a: TrackedAnimation | null): Promise<void> {
    await track(a)?.done;
    if (!alive) throw new Error('shell destroyed');
  }

  function clearInline(el: HTMLElement | null): void {
    if (!el) return;
    el.style.transform = '';
    el.style.transformOrigin = '';
    el.style.opacity = '';
    el.style.clipPath = '';
  }

  /** Each column's hairline, ordered outward from column `i`, with its centre x. */
  function linesFrom(i: number): { line: HTMLElement; cx: number; k: number }[] {
    return cols
      .map(c => ({ c, d: Math.abs(Number(c.dataset.i) - i) }))
      .sort((a, b) => a.d - b.d)
      .map(({ c }, k) => {
        const line = c.querySelector<HTMLElement>('.col__line');
        const r = line?.getBoundingClientRect();
        return line && r && r.width > 0 ? { line, cx: r.left + r.width / 2, k } : null;
      })
      .filter((x): x is { line: HTMLElement; cx: number; k: number } => x !== null);
  }

  /**
   * The row folds into the chosen word: every hairline retracts toward the active title
   * (its transform-origin on the end nearer it), and the sibling titles drift a few px
   * toward it while the existing stagger fades them. BOTH FIT THE 140ms BEFORE THE SWAP:
   * the swap collapses the siblings (`shell.css`), so anything still running after it would
   * be cut off mid-move. The drift is ADDED to the title's own transform (`composite`), so
   * the phone's centring translate is left alone.
   */
  function foldRow(col: HTMLElement, i: number): void {
    const hit = (col.querySelector<HTMLElement>('.col__hit') ?? col).getBoundingClientRect();
    const ax = hit.left + hit.width / 2;
    const ay = hit.top + hit.height / 2;
    for (const { line, cx, k } of linesFrom(i)) {
      const origin = cx < ax ? '100% 50%' : '0% 50%';
      line.style.transformOrigin = origin;
      track(
        animate(line, [{ transform: 'scaleX(1)' }, { transform: 'scaleX(0)' }], {
          duration: ROW_FOLD_MS - 4 * ROW_FOLD_STEP,
          delay: k * ROW_FOLD_STEP,
          easing: EASE.expo,
          fill: 'forwards',
        }),
      );
    }
    for (const c of cols) {
      if (c === col) continue;
      const t = c.querySelector<HTMLElement>('.col__title');
      const r = t?.getBoundingClientRect();
      if (!t || !r) continue;
      const dx = ax - (r.left + r.width / 2);
      const dy = ay - (r.top + r.height / 2);
      const len = Math.hypot(dx, dy) || 1;
      track(
        animate(
          t,
          [
            { transform: 'translate3d(0,0,0)' },
            {
              transform: `translate3d(${round((dx / len) * ROW_DRIFT)}px,${round((dy / len) * ROW_DRIFT)}px,0)`,
            },
          ],
          { duration: ROW_FOLD_MS, easing: EASE.out, composite: 'add', fill: 'forwards' },
        ),
      );
    }
  }

  /**
   * The photograph folds shut onto the rail's line, like a lid. `opacity: 1` rides in the
   * same animation: the swap adds `is-open`, whose CSS hides the backdrop, and the animation
   * keeps it visible until the fold is done — then the CSS open state simply holds it hidden.
   * Queried from the document each time: it belongs to the index page, and is null elsewhere.
   */
  function foldBackdrop(y: number): void {
    const backdrop = document.querySelector<HTMLElement>('.home-backdrop');
    if (!backdrop) return;
    const h = window.innerHeight;
    track(
      animate(
        backdrop,
        [
          { clipPath: 'inset(0px 0px 0px 0px)', opacity: 1 },
          { clipPath: `inset(${round(y)}px 0px ${round(h - y)}px 0px)`, opacity: 1 },
        ],
        { duration: 520, delay: 140, easing: EASE.expo },
      ),
    );
  }

  /** Open: stand up on the row's line, rise with the title, lie down at the inline start. */
  async function railOpen(col: HTMLElement, i: number): Promise<void> {
    if (motionless()) return;
    const y = rowLineY(col);
    const ox = railOriginX(col);
    foldRow(col, i);
    foldBackdrop(y);
    try {
      wipe.style.opacity = '1';
      wipe.style.transformOrigin = `${round(ox)}px 50%`;
      wipe.style.transform = railAt(y, 1);
      await step(
        animate(wipe, [{ transform: railAt(y, 0) }, { transform: railAt(y, 1) }], {
          duration: 240,
          easing: EASE.expo,
        }),
      );
      // The head row's bottom edge: where the open section's title lands. `.cols` starts there
      // in both layouts, so its top is the same before and after the swap.
      const head = colsWrap.getBoundingClientRect().top;
      wipe.style.transform = railAt(head, 1);
      await step(
        animate(wipe, [{ transform: railAt(y, 1) }, { transform: railAt(head, 1) }], {
          duration: 560,
          easing: EASE.expo,
        }),
      );
      wipe.style.transformOrigin = isRTL() ? '100% 50%' : '0% 50%';
      wipe.style.transform = railAt(head, 0);
      await step(
        animate(wipe, [{ transform: railAt(head, 1) }, { transform: railAt(head, 0) }], {
          duration: 240,
          easing: EASE.in,
        }),
      );
    } catch {
      /* interrupted — fall through and clean up */
    } finally {
      clearInline(wipe);
    }
  }

  /**
   * Close: the reverse. The rail stands at the head line, descends with the glyphs to the
   * row's line, and lies down into the active title's hairlines; the photograph opens from the
   * rail outward and the hairlines draw out from their titles. Called right AFTER the swap,
   * so the row is back in place and can be measured.
   */
  async function railClose(col: HTMLElement, i: number): Promise<void> {
    // The open's hairlines and drifts are held by forwards fills; a newer animation would
    // otherwise end and hand them back the retracted state.
    stopMotion();
    for (const c of cols) clearInline(c.querySelector<HTMLElement>('.col__line'));
    if (motionless()) return;
    const y = rowLineY(col);
    const ox = railOriginX(col);
    const head = colsWrap.getBoundingClientRect().top;
    const backdrop = document.querySelector<HTMLElement>('.home-backdrop');
    if (backdrop) {
      const h = window.innerHeight;
      track(
        animate(
          backdrop,
          [
            { clipPath: `inset(${round(y)}px 0px ${round(h - y)}px 0px)` },
            { clipPath: 'inset(0px 0px 0px 0px)' },
          ],
          { duration: 520, easing: EASE.expo },
        ),
      );
    }
    const hit = (col.querySelector<HTMLElement>('.col__hit') ?? col).getBoundingClientRect();
    const ax = hit.left + hit.width / 2;
    for (const { line, cx, k } of linesFrom(i)) {
      const origin = cx < ax ? '100% 50%' : '0% 50%';
      line.style.transformOrigin = origin;
      track(
        animate(line, [{ transform: 'scaleX(0)' }, { transform: 'scaleX(1)' }], {
          duration: 360,
          delay: 240 + k * 40,
          easing: EASE.expo,
        }),
      );
    }
    try {
      wipe.style.opacity = '1';
      wipe.style.transformOrigin = isRTL() ? '100% 50%' : '0% 50%';
      wipe.style.transform = railAt(head, 1);
      await step(
        animate(wipe, [{ transform: railAt(head, 0) }, { transform: railAt(head, 1) }], {
          duration: 240,
          easing: EASE.expo,
        }),
      );
      wipe.style.transform = railAt(y, 1);
      await step(
        animate(wipe, [{ transform: railAt(head, 1) }, { transform: railAt(y, 1) }], {
          duration: 560,
          easing: EASE.expo,
        }),
      );
      wipe.style.transformOrigin = `${round(ox)}px 50%`;
      wipe.style.transform = railAt(y, 0);
      await step(
        animate(wipe, [{ transform: railAt(y, 1) }, { transform: railAt(y, 0) }], {
          duration: 240,
          easing: EASE.in,
        }),
      );
    } catch {
      /* interrupted — fall through and clean up */
    } finally {
      clearInline(wipe);
      for (const c of cols) clearInline(c.querySelector<HTMLElement>('.col__line'));
    }
  }

  /* ======================================================================
     marks — at rest they sit on the six column rules; while a panel is open
     ~~they compress into a centred stepper showing which section you are in~~
     the inner four stay put ~~and~~ — hidden since prompt 40, only the bar shows —
     and the lead becomes a bar over the open column (prompt 39). The geometry and the
     opacities are `markTargets`'.
     ====================================================================== */
  const markHost = document.querySelector<HTMLElement>('.marks');

  // The marks are placed by CSS at 0/20/…/100% of this box, so its width is
  // the only measurement the stepper needs. It is tracked rather than read on
  // demand: reading it during a transition can catch a layout that has not
  // settled, and a stale width puts every mark in the wrong place.
  let markW = 0;
  let markState: number | null = null; // last requested activeIndex

  /**
   * The `fill: 'forwards'` animations this shell has started on the masthead's marks.
   *
   * They are held because the marks OUTLIVE the shell — they live in the layout — and a
   * forwards-filled animation keeps asserting its end state after it finishes. That is the
   * deliberate exception to invariant 1 (`anim.ts`) while the shell is alive; on the way
   * out it is a write to somebody else's element, so `destroy()` cancels them.
   */
  const markAnimations: Animation[] = [];

  const markRO = new ResizeObserver(([entry]) => {
    const w = entry.contentRect.width;
    if (w < 1 || Math.abs(w - markW) < 0.5) return;
    // The FIRST observation is the box's size at creation, not a resize (prompt 39). The
    // marks already sit where `MarkStepper` put them, and an instant re-place here would snap
    // the lead bar to the logo the moment the index is shown again, under the stepper's
    // animation that is gliding it there.
    const first = markW === 0;
    markW = w;
    if (!first) void moveMarks(markState, 1); // re-place instantly
  });
  if (markHost) markRO.observe(markHost);

  function moveMarks(activeIndex: number | null, duration: number = OPEN_MS): Promise<unknown> {
    markState = activeIndex;
    // The geometry — including the RTL mirroring — lives in `./marks`, because the site
    // layout has to place the same stepper on every section route, where no shell exists.
    const w = markW || (markHost?.getBoundingClientRect().width ?? 0);
    const targets = markTargets(activeIndex, w, isRTL(), marks.length);
    return Promise.all(
      targets.map((tg, k) => {
        const m = marks[k];
        const to = `translate3d(${round(tg.x)}px,0,0) scale(${round(tg.s, 100)},1)`;
        const from = getComputedStyle(m).transform;
        const a = animate(m, [{ transform: from === 'none' ? 'none' : from }, { transform: to }], {
          duration,
          easing: EASE.expo,
          delay: duration > 1 ? k * 26 : 0,
          fill: 'forwards',
        });
        if (a) markAnimations.push(a);
        // The same opacity `MarkStepper` writes for this state (prompt 39), so the settled
        // route re-asserts what the transition animated to. On the way to the index every
        // mark is `'0'` and the stage losing `is-open` changes nothing visible.
        m.style.opacity = tg.opacity;
        return a ? a.done : Promise.resolve();
      }),
    );
  }

  /* ======================================================================
     the transition queue

     Every entry point — a click, Esc, a hash change, back/forward — states a
     desired end state rather than starting a transition. A guard that simply
     dropped input while animating would lose clicks and, worse, leave the URL
     pointing at a section the shell never actually opened. Only the most
     recent request is kept: asking for three sections in quick succession
     runs one transition and lands on the third.
     ====================================================================== */
  let queued: { id: string | null; push: boolean } | null = null;

  /**
   * The navigation a PREVENTED click still owes.
   *
   * The click handler below calls `preventDefault()` on the column's own `<a>` and takes
   * responsibility for going there itself, through `onChange` at the end of `runOpen`. If
   * anything between the two throws, `pump`'s catch swallows it — correctly, because a
   * throw there would freeze the queue for the rest of the session — and the reader is left
   * on a title that is a real link, was prevented, and went nowhere. So the promise is
   * recorded when it is made and honoured in the catch: a click either navigates or is not
   * prevented, never both.
   */
  let pendingNav: { id: string; push: boolean } | null = null;

  /** @param id section to show, or null for the index */
  function go(id: string | null, { push = true }: { push?: boolean } = {}): void {
    if (id !== null && !byId.has(id)) return;
    queued = { id, push };
    if (!busy) void pump();
  }

  async function pump(): Promise<void> {
    busy = true;
    try {
      while (queued) {
        const { id, push } = queued;
        queued = null;
        if (id === openId) continue;
        // Moving between two sections retires the current panel first, or two
        // of them end up mounted on top of each other. Only the final step of
        // a hop writes history.
        if (openId) await runClose(id ? false : push);
        if (id) {
          const col = byId.get(id);
          if (col) await runOpen(col, id, push);
        }
      }
    } catch (err) {
      console.error(err);
      // The transition failed after a click was prevented on its behalf. Go anyway —
      // see `pendingNav`.
      if (pendingNav) {
        const owed = pendingNav;
        pendingNav = null;
        onChange?.(owed);
      }
    } finally {
      // `busy` gates the queue, so it is released in a finally and never at
      // the end of the happy path. One throw here would otherwise freeze the
      // shell for the rest of the session.
      busy = false;
    }
  }

  const open = (id: string, opts?: { push?: boolean }): void => go(id, opts);
  const close = (opts?: { push?: boolean }): void => go(null, opts);

  async function runOpen(col: HTMLElement, id: string, push: boolean): Promise<void> {
    pendingNav = { id, push };
    const i = Number(col.dataset.i);
    const others = cols.filter(c => c !== col);

    // 1. the picture card hides at once: nothing is lit
    light(null);

    // 2. the rail stands up on the row; the row folds into the chosen word; the photograph
    //    folds shut onto the rail (prompt 43 — was the vertical wipe)
    const railPromise = railOpen(col, i);

    // 3. siblings leave, staggered outward from the one you picked
    const leaving = others
      .map(c => ({ c, d: Math.abs(Number(c.dataset.i) - i) }))
      .sort((a, b) => a.d - b.d)
      .map(({ c }) => c);

    void stagger(
      leaving.map(c => c.querySelector('.col__title')),
      [{ opacity: 1 }, { opacity: 0 }],
      { duration: 420, step: 45, easing: EASE.out },
    );
    // The vertical rules only exist on the phone's stacked rows now (`home.css` hides them on
    // the desktop row), where this stagger still runs.
    void stagger(
      leaving.map(c => c.querySelector('.col__rule')),
      [{ transform: 'scaleY(1)' }, { transform: 'scaleY(0)' }],
      { duration: 560, step: 45, easing: EASE.expo },
    );

    await wait(ROW_FOLD_MS);

    // 4. THE SWAP. Layout moves in one frame; the glyphs fly the difference.
    const glyphs = [...col.querySelectorAll<HTMLElement>('.col__title .ch')];

    void moveMarks(i);

    await flip(
      glyphs,
      () => {
        stage.classList.add('is-open');
        col.classList.add('is-active');
        // `inert` takes the collapsed columns out of the tab order and off the
        // accessibility tree entirely, so a keyboard user cannot tab into a
        // column that is visually gone.
        cols.forEach(c => {
          if (c !== col) c.setAttribute('inert', '');
        });
      },
      { duration: OPEN_MS, easing: EASE.expo, step: GLYPH_STEP },
    );

    openId = id;
    cursor?.refresh?.();

    // 5. content
    const panel = col.querySelector<HTMLElement>('.panel');
    if (panel) await mountPanel(id, panel);

    if (hint) hint.textContent = t('ui.escToClose');
    if (live) live.textContent = `${t('nav.' + id)} — ${t('ui.opened')}`;
    pendingNav = null;
    onChange?.({ id, push });

    await railPromise;
  }

  /* ======================================================================
     close
     ====================================================================== */
  async function runClose(push: boolean): Promise<void> {
    const col = openId ? byId.get(openId) : undefined;
    if (!col) return;
    const i = Number(col.dataset.i);
    const others = cols.filter(c => c !== col);
    const panel = col.querySelector<HTMLElement>('.panel');

    if (panel) await unmountPanel(panel);

    const glyphs = [...col.querySelectorAll<HTMLElement>('.col__title .ch')];
    void moveMarks(null);

    const flipped = flip(
      glyphs,
      () => {
        stage.classList.remove('is-open');
        col.classList.remove('is-active');
        cols.forEach(c => c.removeAttribute('inert'));
      },
      { duration: OPEN_MS, easing: EASE.expo, step: GLYPH_STEP },
    );
    // The swap has happened (`flip` mutates synchronously): the row is back in place and the
    // rail can find its line.
    const railPromise = railClose(col, i);
    await flipped;

    // siblings return, nearest first
    const returning = others
      .map(c => ({ c, d: Math.abs(Number(c.dataset.i) - i) }))
      .sort((a, b) => a.d - b.d)
      .map(({ c }) => c);

    void stagger(
      returning.map(c => c.querySelector('.col__rule')),
      [{ transform: 'scaleY(0)' }, { transform: 'scaleY(1)' }],
      { duration: 700, step: 50, easing: EASE.expo },
    );
    await stagger(
      returning.map(c => c.querySelector('.col__title')),
      [{ opacity: 0 }, { opacity: 1 }],
      { duration: 520, step: 55, easing: EASE.out },
    );

    openId = null;
    cursor?.refresh?.();
    if (hint) hint.textContent = t('ui.selectSection');
    if (live) live.textContent = t('ui.returned');
    onChange?.({ id: null, push });

    await railPromise;
  }

  /* ======================================================================
     events
     ====================================================================== */
  /**
   * THE PICTURE CARD KEEPS ITS COLUMN LIT (prompt 43). The card (`.home-card`) sits after the
   * five titles and is not a `.col`, so moving the pointer from a title onto it used to read
   * as leaving the column, and the card vanished under the pointer. Moving onto the card
   * keeps the lit column lit; leaving the card for anything that is not a column puts the
   * light out (a column's own `pointerover` takes it otherwise).
   */
  const card = colsWrap.querySelector<HTMLElement>('.home-card');
  const inCard = (n: EventTarget | null): boolean =>
    !!card && n instanceof Node && card.contains(n);

  const onPointerOver = (e: PointerEvent): void => {
    const col = e.target instanceof Element ? e.target.closest<HTMLElement>('.col') : null;
    if (col && !col.contains(e.relatedTarget as Node | null)) hoverIn(col);
  };
  const onPointerOut = (e: PointerEvent): void => {
    const related = e.relatedTarget as Node | null;
    const col = e.target instanceof Element ? e.target.closest<HTMLElement>('.col') : null;
    if (col) {
      if (!col.contains(related) && !inCard(related)) hoverOut(col);
      return;
    }
    if (inCard(e.target) && !inCard(related)) {
      const next = related instanceof Element ? related.closest('.col') : null;
      if (!next && lit) hoverOut(lit);
    }
  };
  colsWrap.addEventListener('pointerover', onPointerOver);
  colsWrap.addEventListener('pointerout', onPointerOut);

  /**
   * THE CLICK IS PREVENTED ONLY WHEN THIS SHELL WILL ACTUALLY HANDLE IT.
   *
   * `.col__hit` is a real `<a>` to a real route, so the browser's own navigation is the
   * fallback and it is always correct. Preventing it and then discovering there is no
   * column for that id — `go()` returns at its first line when `byId` has no entry — turns
   * a working link into a dead one, silently. So the lookup happens BEFORE the
   * `preventDefault`, and anything this shell cannot open is simply left to the anchor.
   */
  const onColsClick = (e: MouseEvent): void => {
    // A click on the picture card opens the section it is showing (prompt 43). The card is
    // not a link — the title's is the accessible route — so there is nothing to prevent.
    if (inCard(e.target)) {
      const id = lit?.dataset.id;
      if (id) open(id);
      return;
    }
    const hit = e.target instanceof Element ? e.target.closest<HTMLElement>('[data-open]') : null;
    const id = hit?.dataset.open;
    if (!id || !byId.has(id)) return;
    e.preventDefault();
    open(id);
  };
  colsWrap.addEventListener('click', onColsClick);

  // Focus drives the same affordances as hover, so keyboard users see the art.
  const onFocusIn = (e: FocusEvent): void => {
    const col = e.target instanceof Element ? e.target.closest<HTMLElement>('.col') : null;
    if (col) {
      col.classList.add('is-focus');
      hoverIn(col);
    }
  };
  const onFocusOut = (e: FocusEvent): void => {
    const col = e.target instanceof Element ? e.target.closest<HTMLElement>('.col') : null;
    if (col) {
      col.classList.remove('is-focus');
      hoverOut(col);
    }
  };
  colsWrap.addEventListener('focusin', onFocusIn);
  colsWrap.addEventListener('focusout', onFocusOut);

  // `#home` lives in the MASTHEAD, which is part of the site layout and therefore
  // outlives this shell across a navigation. Its handler is named so `destroy()` can take
  // it off again; the ones bound to `colsWrap` are dropped with the subtree React unmounts.
  //
  // `#closer` was bound here too until prompt 8 deleted the close button. Escape still
  // closes an open section — `onKeydown` below is where that has always lived, so the
  // behaviour did not go with the button.
  const onHomeClick = (e: Event): void => {
    e.preventDefault();
    close();
  };
  home?.addEventListener('click', onHomeClick);

  const onKeydown = (e: KeyboardEvent): void => {
    if (e.key === 'Escape' && openId) {
      e.preventDefault();
      close();
      return;
    }
    if (openId || busy) return;
    // Left/right move between columns at the index level — by VISUAL direction: on `/fa` the
    // row runs right to left (prompt 43), so ArrowLeft is the next section there.
    if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
      const focused =
        document.activeElement instanceof Element
          ? document.activeElement.closest<HTMLElement>('.col')
          : null;
      const at = focused ? Number(focused.dataset.i) : -1;
      const forward = (e.key === 'ArrowRight') !== isRTL();
      const next = forward ? Math.min(cols.length - 1, at + 1) : Math.max(0, at <= 0 ? 0 : at - 1);
      cols[next]?.querySelector<HTMLElement>('.col__hit')?.focus();
      e.preventDefault();
    }
  };
  addEventListener('keydown', onKeydown);

  // The mark stepper re-places itself through its ResizeObserver; the cursor
  // only needs its cached target rect invalidated.
  let rt: ReturnType<typeof setTimeout> | undefined;
  const onResize = (): void => {
    clearTimeout(rt);
    rt = setTimeout(() => cursor?.refresh?.(), 120);
  };
  addEventListener('resize', onResize, { passive: true });

  /**
   * Undo every write `runOpen` made to an element this shell does not own.
   *
   * ─── WHY THIS EXISTS: THE COLUMNS ARE NOT UNMOUNTED ────────────────────────────
   * The assumption this file was written on — and the one `ShellTransition`'s header
   * still states — was that leaving the index unmounts the column subtree, so anything
   * written onto a `.col` goes with it. IT DOES NOT. The App Router keeps a visited
   * segment MOUNTED AND HIDDEN (React writes `display: none !important` inline on
   * `#cols`), which is what makes Back instant, so the five `.col` elements survive the
   * round trip as THE SAME NODES. Measured, not reasoned about: an expando stamped on
   * them before the navigation is still there afterwards.
   *
   * The effects DO tear down and re-run, so `destroy()` is called and `createShell` runs
   * again on the way back — over the same, still-dirty, DOM. The four columns `runOpen`
   * marked `inert` were therefore still `inert` on the index: an `inert` element receives
   * no pointer event, no hover and no focus, so four of the five columns were dead until
   * a full reload built the document again. That is the whole bug.
   *
   * `is-open` ON `#stage` IS DELIBERATELY NOT TOUCHED HERE, and that is the other half of
   * the fix. `Stage` renders that class from the pathname, which is the truth and which
   * has to be in the server HTML — a deep link to `/en/projects` must not paint the index
   * layout for a frame. So `Stage` owns the durable value and this file only ANTICIPATES
   * it for the navigation the transition is itself about to cause. Removing it here would
   * strip a class React's own prop still claims is present, and React does not re-write a
   * prop that has not changed: the section route would lose its chrome. One owner per
   * class; see `Stage.tsx`.
   */
  function resetColumnState(): void {
    for (const col of cols) {
      col.classList.remove('is-active', 'is-hover', 'is-focus');
      col.removeAttribute('inert');
      setRule(col, false);
    }
    lit = null;
    // The rail motion (prompt 43). The App Router keeps the index mounted and HIDDEN across a
    // navigation, so anything left here comes back with it: a fold still in flight, or an
    // inline clip-path, would leave the photograph shut when Back returns to the index. So
    // every animation it started is cancelled, and every inline value it wrote is cleared, on
    // the rail, on each hairline and on the photograph.
    stopMotion();
    clearInline(wipe);
    for (const col of cols) {
      clearInline(col.querySelector<HTMLElement>('.col__line'));
      clearInline(col.querySelector<HTMLElement>('.col__title'));
    }
    clearInline(document.querySelector<HTMLElement>('.home-backdrop'));
    // The marks live in the MASTHEAD and outlive every shell. `MarkStepper` owns their
    // resting position and re-asserts it on each pathname change, so what has to go is
    // only what this shell wrote on top: its own `fill: 'forwards'` animations and the
    // inline opacity it set on ~~the active dot~~ every mark (prompt 39). Cleared, not zeroed:
    // on the index CSS hides every mark (`.stage:not(.is-open) .mark`, prompt 38), and on a
    // section route `MarkStepper`'s effect, re-run by the pathname change, writes them again.
    // Each mark's CURRENT position is committed inline before its animation is cancelled
    // (prompt 39): cancelling alone drops the lead bar back to its resting 0% for a frame
    // before `MarkStepper` re-asserts it over the open column — a flash of a full-strength bar
    // on the logo. `MarkStepper` reads that inline value as its from-keyframe and clears it,
    // so no inline transform outlives the hand-off. `commitStyles` throws on an element that
    // is not rendered (`.marks` is `display: none` below 860px), where there is nothing to see.
    for (const animation of markAnimations) {
      try {
        animation.commitStyles();
      } catch {
        /* not rendered: nothing to hand off */
      }
      animation.cancel();
    }
    markAnimations.length = 0;
    for (const mark of marks) mark.style.opacity = '';
    openId = null;
  }

  function destroy(): void {
    alive = false;
    // Queued work first: a transition still in flight would otherwise reach for
    // elements React has already detached.
    queued = null;
    pendingNav = null;
    colsWrap.removeEventListener('pointerover', onPointerOver);
    colsWrap.removeEventListener('pointerout', onPointerOut);
    colsWrap.removeEventListener('click', onColsClick);
    colsWrap.removeEventListener('focusin', onFocusIn);
    colsWrap.removeEventListener('focusout', onFocusOut);
    home?.removeEventListener('click', onHomeClick);
    removeEventListener('keydown', onKeydown);
    removeEventListener('resize', onResize);
    clearTimeout(rt);
    markRO.disconnect();
    resetColumnState();
  }

  /**
   * Re-render everything language-dependent. The open panel is rebuilt from
   * scratch rather than patched: its markup is generated from data anyway, so
   * a rebuild is both simpler and guaranteed complete.
   */
  async function relang(): Promise<void> {
    setTitles();
    if (hint) hint.textContent = openId ? t('ui.escToClose') : t('ui.selectSection');
    if (openId) {
      const panel = byId.get(openId)?.querySelector<HTMLElement>('.panel');
      if (panel) {
        await unmountPanel(panel);
        await mountPanel(openId, panel);
      }
    }
    const activeCol = openId ? byId.get(openId) : undefined;
    void moveMarks(activeCol ? Number(activeCol.dataset.i) : null, 1);
  }

  setTitles();

  return {
    open,
    close,
    warmArt,
    relang,
    destroy,
    get openId() {
      return openId;
    },
    get busy() {
      return busy;
    },
  };
}
