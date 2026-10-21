// src/common/components/layout/MarkStepper.tsx
'use client';
/**
 * The six masthead marks.
 *
 * At rest they sit on the six column rules. ~~On a section route they compress into a
 * centred stepper whose active dot names the section you are in~~ On a section route (prompt
 * 39) the four inner dots stay on the inner column rules and the lead mark becomes a bar at the
 * centre of the current section's column — and under RTL that column is MIRRORED, because the
 * marks are laid out left-to-right while the columns run right-to-left, so an unmirrored bar
 * points at the wrong column for every Persian reader (`legacy/README.md` records this).
 *
 * The geometry is `markTargets` in `common/lib/motion/marks`, shared with the shell
 * transition rather than re-derived — see that file for why there are two drivers.
 *
 * This component owns the RESTING and SETTLED positions. The shell transition owns the
 * animation BETWEEN them while a column is opening; it writes the same values through the
 * same function, so when the route commits and this effect re-runs, it re-asserts the
 * position the transition just animated to. Nothing moves.
 *
 * ~~AT REST, THE TWO OUTER MARKS ARE HIDDEN (prompt 20). Mark 0 sits at `--x: 0%` and the
 * last mark at `--x: 100%` — the outer edges of the first and last column — and the owner
 * asked for the square dot there gone. The four marks between columns (1–4) are
 * untouched.~~ AT REST, EVERY MARK IS HIDDEN (prompt 38): the owner asked for no dots on the
 * index page at all. ~~Every mark once a section is open is untouched: five sections need
 * five steps plus the lead bar, so the stepper still shows all six.~~ On a section route ~~the
 * inner four show,~~ the inner four are hidden (prompt 40: hidden; only the bar shows), the
 * 100% mark stays hidden and ~~the lead is the bar (prompt 39)~~ the lead bar is hidden too
 * (2026-10-21: the owner asked for no mark on any page). Which mark
 * shows is decided by `markTargets`, not here: each target carries its opacity, and the shell
 * transition writes the same one. `place()` below is the one place it is applied for a
 * settled route. `route.css` backs it with
 * `.stage:not(.is-open) .mark { opacity: 0 }`, so the server's HTML, the moment before this
 * effect runs, and the shell's own clears of the inline value (`motion/shell.ts`) all agree;
 * and the intro (`motion/preload.ts`) does not fade in a mark that rests hidden.
 */
import { useEffect, useRef, type CSSProperties } from 'react';
import { usePathname } from 'next/navigation';
import { NAV } from '@/common/constants/site';
import { animate, EASE, markTargets, round } from '@/common/lib/motion';
import { sectionSegment } from './Stage';

/** One mark on every column rule: the columns in NAV, plus the closing edge. */
const MARK_COUNT = NAV.length + 1;
const SETTLE_MS = 900;

export interface MarkStepperProps {
  isRTL: boolean;
}

export function MarkStepper({ isRTL }: MarkStepperProps) {
  const host = useRef<HTMLDivElement>(null);
  const section = sectionSegment(usePathname());
  const index = NAV.findIndex(item => item.id === section);
  const activeIndex = index < 0 ? null : index;
  // A section route NAV does not list (an unknown segment's 404) ~~still shows the dots,
  // with no bar~~ shows no bar and, since prompt 40, no dots — the stage is `is-open` there
  // too (`Stage`).
  const open = section !== null;

  useEffect(() => {
    const node = host.current;
    if (!node) return;

    const marks = [...node.querySelectorAll<HTMLElement>('.mark')];
    // The width `place` last used. The observer below fires once on `observe()` with the
    // same width; re-placing then would snap every mark to its target in one frame, cutting
    // off the animation `place(SETTLE_MS)` just started (prompt 39: the lead bar gliding
    // between columns).
    let placedWidth = 0;

    const place = (duration: number): void => {
      // One measurement, on a discrete event — never per mark, which would force a
      // layout flush between every write.
      const width = node.getBoundingClientRect().width;
      if (width < 1) return;
      placedWidth = width;

      markTargets(activeIndex, width, isRTL, marks.length, open).forEach((target, k) => {
        const mark = marks[k];
        if (!mark) return;
        const to = `translate3d(${round(target.x)}px,0,0) scale(${round(target.s, 100)},1)`;
        const style = getComputedStyle(mark);
        const from = style.transform;
        // A mark nobody can see has nowhere to travel FROM (prompt 39): the lead on a deep
        // link rests hidden on 0%, the logo's edge, and gliding it from there would be a bar
        // flying out of the logo. It appears in place; a visible one still glides.
        const step = style.opacity === '0' ? 1 : duration;
        // `fill: 'forwards'` is the deliberate exception to the layer's default: this is
        // a RESTING position CSS cannot express (it depends on a measured width), so the
        // animation has to keep holding it after it ends.
        animate(mark, [{ transform: from === 'none' ? 'none' : from }, { transform: to }], {
          duration: step,
          easing: EASE.expo,
          delay: step > 1 ? k * 26 : 0,
          fill: 'forwards',
        });
        // The shell's `destroy()` hands a mark's position over INLINE (`motion/shell.ts`); it
        // was the from-keyframe just read, and this animation holds the mark from here on.
        mark.style.transform = '';
        // At rest (no section open) every mark is hidden (prompt 38; ~~only the outer two~~,
        // prompt 20). ~~With a section open all marks show, the active one full strength.~~
        // ~~With a section open the inner four show and the lead bar is at full strength
        // (prompt 39).~~ With a section open every mark is hidden too (2026-10-21). The target
        // says which; see `markTargets`.
        mark.style.opacity = target.opacity;
      });
    };

    place(SETTLE_MS);

    // The marks are placed as a fraction of this box, so its width is the only thing a
    // resize can invalidate. Re-place instantly: an animated re-place during a drag
    // queues one animation per resize frame.
    const observer = new ResizeObserver(([entry]) => {
      if (entry && Math.abs(entry.contentRect.width - placedWidth) < 0.5) return;
      place(1);
    });
    observer.observe(node);
    return () => observer.disconnect();
  }, [activeIndex, isRTL, open]);

  return (
    <div className="marks" aria-hidden="true" ref={host}>
      {Array.from({ length: MARK_COUNT }, (_, k) => (
        <i
          key={k}
          className={k === 0 ? 'mark mark--lead' : 'mark'}
          // The resting position, set here rather than by `shell.css`'s six `nth-child`
          // rules, so the marks stay on the column rules whatever NAV holds.
          style={{ '--x': `${(k / NAV.length) * 100}%` } as CSSProperties}
        />
      ))}
    </div>
  );
}
