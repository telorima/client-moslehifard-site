// src/common/lib/motion/marks.ts
/**
 * Where the six masthead marks sit — pure geometry, no DOM.
 *
 * At rest the marks land exactly on the six column rules (0%, 20% … 100%, placed by
 * `--x` in `shell.css`). ~~While a section is open they compress into a centred stepper and
 * the dot for the current section grows, so the masthead stops being decoration and starts
 * being a position indicator.~~ While a section is open (prompt 39) ~~the four inner dots STAY
 * on the inner column rules (20/40/60/80%),~~ the four inner marks keep their places on the
 * inner column rules (20/40/60/80%) but are HIDDEN (prompt 40: only the bar shows), the 100%
 * mark is hidden, and the lead mark (mark 0) leaves the 0% edge for the CENTRE of the current
 * section's column, ~~drawn there as a bar at full strength~~ hidden as well (2026-10-21: the
 * owner asked for the bar gone too). ~~The masthead reads as the index's column grid with "you
 * are here" between two of its rules.~~ ~~The masthead reads as one bar over the column you are
 * in.~~ The masthead shows no mark on any page. The outer two positions stay empty (prompt 20): 0% sits on the
 * logo and 100% on the theme and language switches.
 *
 * VISIBILITY IS PART OF THE GEOMETRY (prompt 39). Each target carries the inline opacity its
 * driver writes, so the two drivers cannot disagree about which dot shows either.
 *
 * EXTRACTED IN PROMPT 4, and this is the only reason: on the static site the stepper had
 * exactly one driver — the shell's open/close transition, which owned the whole document.
 * With real routes there are two. The shell drives it during the transition off the home
 * page, and the site layout drives it on every section route, where no shell exists at all
 * (a reader who deep-links to `/en/projects` never plays a transition and must still see
 * the first dot grown). Two drivers computing the same geometry from two copies of the
 * numbers is how the stepper ends up mirrored in one place and not the other.
 *
 * ~~The numbers and the mirroring are unchanged from `legacy/js/ui/shell.js`.~~ The mirroring
 * is unchanged from `legacy/js/ui/shell.js`; the numbers changed in prompt 39.
 */

// ~~`MARK_GAP`, the pixel gap between adjacent dots once compressed (18).~~ Removed in
// prompt 39: nothing compresses any more, and nothing but the barrel re-export named it.

/**
 * How much the lead mark grows into a bar. Horizontal only — a taller dot reads as a
 * different mark. ~~2.6~~ 8 since prompt 39: the bar is 24px, the "4px to 28px" the legacy
 * reference grew it by (`shell.css`'s `.mark--lead` comment), so it reads as a bar beside
 * the 3px dots rather than as a slightly wider dot.
 */
export const MARK_ACTIVE_SCALE = 8;

/** Sections the stepper indexes: the five columns. The sixth mark is the lead bar. */
export const MARK_SECTIONS = 5;

/**
 * The inline opacity a driver writes on a mark: `'0'` hidden, `'1'` the lead bar at full
 * strength, `''` hands the mark back to CSS (`shell.css`'s `0.85` on a section route,
 * `route.css`'s `0` on the index).
 */
export type MarkOpacity = '0' | '1' | '';

export interface MarkTarget {
  /** Translation from the mark's CSS resting position, in px. */
  x: number;
  /** Horizontal scale. */
  s: number;
  /** The inline opacity to write. See `MarkOpacity`. */
  opacity: MarkOpacity;
}

/**
 * @param activeIndex column index 0–4, or `null` when no column is the current one
 * @param width       measured width of the `.marks` box; the marks are placed as a
 *                    percentage of it, so it is the only measurement the geometry needs
 * @param isRTL       Persian. The marks are laid out left-to-right (`left: var(--x)`), but
 *                    the columns run right-to-left, so the column the lead bar marks is
 *                    mirrored to match what the reader actually sees.
 * @param count       number of marks, including the lead bar at index 0
 * @param open        whether a section route is showing. Defaults to "a column is active".
 *                    `false` is the index: every mark hidden. `true` with no active column
 *                    (a section route NAV does not list) shows ~~the inner dots and~~ no bar
 *                    and, since prompt 40, no dots either: nothing.
 */
export function markTargets(
  activeIndex: number | null,
  width: number,
  isRTL: boolean,
  count: number,
  open: boolean = activeIndex != null,
): MarkTarget[] {
  // One mark per column rule, so `count - 1` columns. Derived rather than read from
  // `MARK_SECTIONS` so the geometry follows NAV when sections are hidden or restored.
  const sections = Math.max(1, count - 1);

  if (!open) return Array.from({ length: count }, () => ({ x: 0, s: 1, opacity: '0' }));

  const active = activeIndex == null ? null : isRTL ? sections - 1 - activeIndex : activeIndex;

  return Array.from({ length: count }, (_, k): MarkTarget => {
    if (k === 0) {
      // The lead rests at 0% (the logo's edge). With a column current it travels to that
      // column's centre, between its two rules; with none it stays hidden at its rest.
      // ~~drawn there as a bar at full strength~~ HIDDEN TOO since 2026-10-21: the owner asked
      // for no mark at all, the bar included. `x` and `s` still say where it would be.
      if (active == null) return { x: 0, s: 1, opacity: '0' };
      return { x: ((active + 0.5) / sections) * width, s: MARK_ACTIVE_SCALE, opacity: '0' };
    }
    // The 100% edge sits on the masthead's switches (prompt 20): hidden.
    if (k === count - 1) return { x: 0, s: 1, opacity: '0' };
    // The inner column rules: on their own resting position, ~~at CSS's strength~~ HIDDEN
    // (prompt 40: the owner asked for no dots, only the bar). `x` and `s` are still the
    // resting ones, so bringing the dots back is this one `opacity` — `''` hands them back
    // to CSS, and `route.css`'s prompt-40 rule would need the same one-word change.
    return { x: 0, s: 1, opacity: '0' };
  });
}
