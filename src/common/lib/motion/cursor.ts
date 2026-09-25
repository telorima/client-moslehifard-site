// src/common/lib/motion/cursor.ts
/**
 * The custom cursor.
 *
 * A dot that tracks the pointer exactly and a ring that springs after it. Over
 * anything marked `.magnet` (or any link/button), the ring is pulled toward
 * the element's centre and grows — so targets feel like they attract the
 * cursor rather than merely highlighting under it.
 *
 * Pointer coordinates are recorded in the event and consumed on the shared
 * ticker; the handler itself never reads layout, so moving the mouse cannot
 * cause a synchronous reflow.
 *
 * Ported from `legacy/js/ui/cursor.js`. No 'use client' here — see anim.ts.
 */
import { onTick, spring, damp, round, reduced } from './anim';

const MAGNET_SEL = '.magnet, a[href], button:not([disabled]), .card, .row, .fopt, .col__hit';

/** What `initCursor` hands back. `refresh` is called after any layout change. */
export interface CursorHandle {
  refresh?: () => void;
  /**
   * Give the page the NATIVE pointer back and stop drawing this one, until the returned
   * release is called. The photograph viewer holds it while open (prompt 22): the viewer's
   * fullscreen paints only its own element, where `#cursor` is not, so under
   * `html.has-cursor` a fullscreen viewer had no pointer at all; and a blended layer over a
   * zoomed photograph, redrawn every frame, is the last thing a busy frame needs.
   * Holds nest; the cursor comes back when the last one is released. Absent on the inert
   * handle (touch, reduced motion), where there is nothing to suspend.
   */
  suspend?: () => () => void;
  destroy: () => void;
}

export function initCursor(): CursorHandle {
  const root = document.getElementById('cursor');
  if (!root) return { destroy() {} };

  // No custom cursor on touch, or when the visitor asked for less motion.
  const fine = window.matchMedia('(pointer: fine)').matches;
  if (!fine || reduced()) return { destroy() {} };

  const ring = root.querySelector<HTMLElement>('.cursor__ring');
  const dot = root.querySelector<HTMLElement>('.cursor__dot');
  const label = root.querySelector<HTMLElement>('.cursor__label');
  if (!ring || !dot || !label) return { destroy() {} };

  document.documentElement.classList.add('has-cursor');

  let px = innerWidth / 2;
  let py = innerHeight / 2; // raw pointer
  let live = false;

  const rx = spring(px, { stiffness: 210, damping: 24 });
  const ry = spring(py, { stiffness: 210, damping: 24 });
  const rs = spring(1, { stiffness: 260, damping: 26 }); // ring scale
  rx.jump(px);
  ry.jump(py);

  let target: HTMLElement | null = null; // currently magnetised element
  let targetRect: DOMRect | null = null;
  let pull = 0; // 0 = free, 1 = fully snapped

  /* -- pointer ----------------------------------------------------------- */
  // While suspended the pointer is still TRACKED, so the ring resumes where the pointer
  // is, but nothing is shown and nothing is measured.
  let holds = 0;
  let destroyed = false;

  const onMove = (e: PointerEvent): void => {
    px = e.clientX;
    py = e.clientY;
    if (!live && !holds) {
      live = true;
      root.classList.add('is-live');
      rx.jump(px);
      ry.jump(py);
    }
  };

  const onOver = (e: PointerEvent): void => {
    if (holds) return;
    const el = e.target instanceof Element ? e.target.closest<HTMLElement>(MAGNET_SEL) : null;
    if (el === target) return;
    target = el;
    // One read here, on a discrete event — not on every frame.
    targetRect = el ? el.getBoundingClientRect() : null;

    /**
     * NOTHING SETS `data-cursor` ANY MORE (2026-09-20). Prompt 16 took the label off the
     * index columns; this removes the last four — the "View" on a project, media and design
     * card, and on a media page's related project — at the owner's request. The ring still
     * magnetises to every element in `MAGNET_SEL` and grows over it, it just says nothing.
     *
     * The machinery is LEFT IN PLACE rather than torn out, exactly as prompt 16 left it:
     * `text` is now always empty, so the label stays hidden and the ring takes its
     * no-label scale (1.55). One attribute brings the label back if it is ever wanted.
     */
    const text = el?.dataset.cursor || '';
    label.textContent = text;
    root.classList.toggle('has-label', Boolean(text));
    rs.target = el ? (text ? 1.85 : 1.55) : 1;
  };

  const onDown = (): void => {
    rs.target = target ? 1.2 : 0.7;
  };
  const onUp = (): void => {
    rs.target = target ? 1.55 : 1;
  };
  const onLeave = (): void => {
    live = false;
    root.classList.remove('is-live');
  };
  const onEnter = (): void => {
    if (holds) return;
    live = true;
    root.classList.add('is-live');
  };

  addEventListener('pointermove', onMove, { passive: true });
  addEventListener('pointerover', onOver, { passive: true });
  addEventListener('pointerdown', onDown, { passive: true });
  addEventListener('pointerup', onUp, { passive: true });
  document.addEventListener('pointerleave', onLeave, { passive: true });
  document.addEventListener('pointerenter', onEnter, { passive: true });

  // Rects go stale when the layout moves underneath a held pointer.
  const invalidate = (): void => {
    targetRect = target && target.isConnected ? target.getBoundingClientRect() : null;
    if (!targetRect) {
      target = null;
      rs.target = 1;
      root.classList.remove('has-label');
    }
  };
  addEventListener('resize', invalidate, { passive: true });

  /* -- frame ------------------------------------------------------------- */
  const frame = (dt: number): void => {
    // How strongly the ring is drawn toward the target's centre.
    const want = targetRect ? 1 : 0;
    pull = damp(pull, want, 0.0001, dt);

    let tx = px;
    let ty = py;
    if (targetRect && pull > 0.001) {
      const cx = targetRect.left + targetRect.width / 2;
      const cy = targetRect.top + targetRect.height / 2;
      // Cap the pull so the ring never leaves the pointer far behind on a
      // wide element like a table row.
      const maxPull = Math.min(46, targetRect.width / 2);
      const dx = Math.max(-maxPull, Math.min(maxPull, cx - px));
      const dy = Math.max(-maxPull, Math.min(maxPull, cy - py));
      tx = px + dx * pull * 0.55;
      ty = py + dy * pull * 0.55;
    }

    rx.target = tx;
    ry.target = ty;
    rx.step(dt);
    ry.step(dt);
    rs.step(dt);

    ring.style.transform = `translate3d(${round(rx.value)}px, ${round(ry.value)}px, 0) scale(${round(rs.value, 1000)})`;
    dot.style.transform = `translate3d(${round(px)}px, ${round(py)}px, 0)`;
    label.style.transform = `translate3d(${round(rx.value)}px, ${round(ry.value)}px, 0)`;
  };
  let stop = onTick(frame);

  const suspend = (): (() => void) => {
    holds += 1;
    if (holds === 1) {
      stop();
      stop = () => {};
      live = false;
      target = null;
      targetRect = null;
      root.classList.remove('is-live', 'has-label');
      document.documentElement.classList.remove('has-cursor');
    }
    let released = false;
    return () => {
      if (released) return;
      released = true;
      holds -= 1;
      if (holds > 0 || destroyed) return;
      document.documentElement.classList.add('has-cursor');
      rs.jump(1);
      // Live again on the next move, which jumps the ring to wherever the pointer is.
      stop = onTick(frame);
    };
  };

  return {
    /** Re-measure after a layout change (panel open/close). */
    refresh: invalidate,
    suspend,
    destroy() {
      destroyed = true;
      stop();
      removeEventListener('pointermove', onMove);
      removeEventListener('pointerover', onOver);
      removeEventListener('pointerdown', onDown);
      removeEventListener('pointerup', onUp);
      removeEventListener('resize', invalidate);
      document.removeEventListener('pointerleave', onLeave);
      document.removeEventListener('pointerenter', onEnter);
      document.documentElement.classList.remove('has-cursor');
      root.classList.remove('is-live');
    },
  };
}
