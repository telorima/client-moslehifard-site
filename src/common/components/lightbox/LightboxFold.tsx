// src/common/components/lightbox/LightboxFold.tsx
'use client';
/**
 * The facts in the viewer's sidebar, clipped to about five rows with a More / Less toggle
 * (prompt 19; pargar's `max-height: 109px` and its "More" / "Less").
 *
 * The clip is CSS (`.lbx-fold__body` in `route.css`), computed from the row's own height
 * rather than a pixel count. This leaf only owns the toggle, and the toggle only appears
 * when the list ACTUALLY overflows: measured after mount (`scrollHeight > clientHeight`)
 * and again whenever the clipped box changes size. That includes the viewer opening below
 * 1280px, where the sidebar is `display: none`, both heights are 0 and no toggle renders,
 * then the window widening past 1280px while the viewer is open.
 *
 * `aria-expanded` and `aria-controls` name the state and the box the button changes.
 */
import { useEffect, useId, useRef, useState, type ReactNode } from 'react';

export interface LightboxFoldProps {
  moreLabel: string;
  lessLabel: string;
  children: ReactNode;
}

export function LightboxFold({ moreLabel, lessLabel, children }: LightboxFoldProps) {
  const id = useId();
  const body = useRef<HTMLDivElement>(null);
  const [open, setOpen] = useState(false);
  const [overflows, setOverflows] = useState(false);

  useEffect(() => {
    const node = body.current;
    // Measured only while clipped: an open list has nothing hidden to measure, and the
    // toggle stays so it can be closed again.
    if (!node || open) return;
    const measure = () => setOverflows(node.scrollHeight > node.clientHeight);
    measure();
    if (typeof ResizeObserver === 'undefined') return;
    const observer = new ResizeObserver(measure);
    observer.observe(node);
    return () => observer.disconnect();
  }, [open]);

  return (
    <div className="lbx-fold">
      <div id={id} ref={body} className="lbx-fold__body" data-open={open || undefined}>
        {children}
      </div>
      {(overflows || open) && (
        <div className="lbx-fold__foot">
          <button
            type="button"
            className="lbx-fold__toggle"
            aria-expanded={open}
            aria-controls={id}
            onClick={() => setOpen(value => !value)}
          >
            {open ? lessLabel : moreLabel}
          </button>
        </div>
      )}
    </div>
  );
}
