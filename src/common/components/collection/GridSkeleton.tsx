// src/common/components/collection/GridSkeleton.tsx
/**
 * A tile grid, shape-accurate and empty — the route fallback for the Design and Media
 * lists.
 *
 * SHAPE-ACCURATE is the requirement, not "a loading indicator": the same rail, the same
 * card count and the same picture-then-title tile as the real screen, so nothing moves
 * when the content arrives. A spinner, or a skeleton with the wrong number of boxes,
 * produces a layout jump that reads as a bug and undoes the reason for streaming at all.
 *
 * Both lists are small and fixed (9 works, 14 entries), so `cards` is passed rather than
 * guessed — `ProjectsScreenSkeleton` renders one screenful of 76 because the rest are
 * below the fold, and these two have no fold.
 *
 * ─── PARGAR'S TILE (prompt 25) ─────────────────────────────────────────────────────
 * Redrawn from the split text | picture card to match `DesignCard` / `MediaCard`: a
 * square over a short centred title bar, inside `.grid.grid--tiles` — the same modifier
 * the real screens now render, so this skeleton is one of `.grid`'s five users that
 * carries it (`route.css`).
 */
import { Skeleton } from '@/common/components/loader';

export interface GridSkeletonProps {
  cards: number;
  /** How many option rows the rail stands in for. */
  railOptions: number;
}

export function GridSkeleton({ cards, railOptions }: GridSkeletonProps) {
  return (
    <div className="route" aria-hidden="true">
      <div className="route__rail">
        <Skeleton className="mb-4 h-3 w-24" />
        <Skeleton className="mb-3 h-4 w-full" />
        {Array.from({ length: railOptions }, (_, i) => (
          <Skeleton key={i} className="mb-3 h-3 w-3/4" />
        ))}
      </div>

      <div className="route__main">
        <div className="grid--tiles grid">
          {Array.from({ length: cards }, (_, i) => (
            /* The tile's own shape (prompt 25): a square frame, then a short centred
               title bar under it — pargar's picture-then-title, nothing else. */
            <div key={i}>
              <Skeleton className="aspect-square w-full" />
              <Skeleton className="mx-auto mt-2 h-3 w-1/2" />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
