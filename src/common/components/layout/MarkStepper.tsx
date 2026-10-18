// src/common/components/layout/MarkStepper.tsx
'use client';
/**
 * The six masthead marks.
 *
 * At rest they sit on the six column rules. On a section route they compress into a
 * centred stepper whose active dot names the section you are in — and under RTL the dot
 * that grows is MIRRORED, because the stepper is laid out left-to-right while the columns
 * run right-to-left, so an unmirrored stepper points at the wrong column for every Persian
 * reader (`legacy/README.md` records this).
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
 * index page at all. Every mark once a section is open is untouched: five sections need
 * five steps plus the lead bar, so the stepper still shows all six. `place()` below is the
 * one place both states are decided for a settled route. `route.css` backs it with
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

  useEffect(() => {
    const node = host.current;
    if (!node) return;

    const marks = [...node.querySelectorAll<HTMLElement>('.mark')];

    const place = (duration: number): void => {
      // One measurement, on a discrete event — never per mark, which would force a
      // layout flush between every write.
      const width = node.getBoundingClientRect().width;
      if (width < 1) return;

      markTargets(activeIndex, width, isRTL, marks.length).forEach((target, k) => {
        const mark = marks[k];
        if (!mark) return;
        const to = `translate3d(${round(target.x)}px,0,0) scale(${round(target.s, 100)},1)`;
        const from = getComputedStyle(mark).transform;
        // `fill: 'forwards'` is the deliberate exception to the layer's default: this is
        // a RESTING position CSS cannot express (it depends on a measured width), so the
        // animation has to keep holding it after it ends.
        animate(mark, [{ transform: from === 'none' ? 'none' : from }, { transform: to }], {
          duration,
          easing: EASE.expo,
          delay: duration > 1 ? k * 26 : 0,
          fill: 'forwards',
        });
        // At rest (no section open) every mark is hidden (prompt 38; ~~only the outer two~~,
        // prompt 20). With a section open all marks show, the active one full strength.
        const hideAtRest = activeIndex == null;
        mark.style.opacity = hideAtRest
          ? '0'
          : activeIndex != null && k === activeIndex + 1
            ? '1'
            : '';
      });
    };

    place(SETTLE_MS);

    // The marks are placed as a fraction of this box, so its width is the only thing a
    // resize can invalidate. Re-place instantly: an animated re-place during a drag
    // queues one animation per resize frame.
    const observer = new ResizeObserver(() => place(1));
    observer.observe(node);
    return () => observer.disconnect();
  }, [activeIndex, isRTL]);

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
