// src/common/components/collection/GalleryReveal.tsx
'use client';
/**
 * The gallery's first photographs, and a button that brings in the rest.
 *
 * ═══ WHY THE REST IS NOT MOUNTED, RATHER THAN HIDDEN ══════════════════════════════
 * The owner's words: past ten photographs, "I don't want the images will show to user at
 * first look". Hiding them with CSS would still MOUNT them, and a mounted photograph is
 * one that downloads when it nears the viewport and one that registers with the lightbox,
 * so the "hidden" pictures would still be in the prev/next set. So `rest` is server-rendered
 * `<figure>`s the parent built, carried in the RSC payload, and simply not rendered until the
 * button is pressed. Nothing downloads before that, and the lightbox's set is exactly what
 * the reader can see. After the press they mount, register in document order, and the
 * lightbox walks them in page order like the first ten.
 *
 * ═══ FOCUS ════════════════════════════════════════════════════════════════════════
 * The button disappears when pressed, which would drop a keyboard reader's focus on the
 * `<body>`. Focus moves to the first photograph that just appeared instead, which is also
 * where their reading continues.
 */
import { useEffect, useRef, useState, type ReactNode } from 'react';

export interface GalleryRevealProps {
  /** The figures shown from the start. */
  initial: ReactNode;
  /** The figures shown after the button, in order. Not mounted until then. */
  rest: ReactNode;
  /** How many figures `initial` holds: the index of the first one `rest` adds. */
  initialCount: number;
  /** The button's text, already translated by the caller. */
  moreLabel: string;
}

export function GalleryReveal({ initial, rest, initialCount, moreLabel }: GalleryRevealProps) {
  const [open, setOpen] = useState(false);
  const grid = useRef<HTMLDivElement>(null);
  const focusOnOpen = useRef(false);

  useEffect(() => {
    if (!open || !focusOnOpen.current) return;
    focusOnOpen.current = false;
    // The first new figure's lightbox button, or the figure itself if it has none.
    const first = grid.current?.children[initialCount];
    const target = first?.querySelector<HTMLElement>('button') ?? (first as HTMLElement | null);
    target?.focus();
  }, [open, initialCount]);

  return (
    <>
      <div className="gband" ref={grid}>
        {initial}
        {open && rest}
      </div>
      {!open && (
        <div className="gband__more">
          {/*
            A plain `<button>` with a `route.css` class, not `ds/Button`: on the public site
            `base.css`'s unlayered `button` rule strips every Tailwind utility off it.
          */}
          <button
            type="button"
            className="gband__more-btn magnet"
            onClick={() => {
              focusOnOpen.current = true;
              setOpen(true);
            }}
          >
            {moreLabel}
          </button>
        </div>
      )}
    </>
  );
}
