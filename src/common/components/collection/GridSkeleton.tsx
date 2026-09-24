// src/common/components/collection/GridSkeleton.tsx
/**
 * A card grid, shape-accurate and empty — the route fallback for the Design and Media
 * lists.
 *
 * SHAPE-ACCURATE is the requirement, not "a loading indicator": the same rail, the same
 * card count and the same text | picture split as the real screen, so nothing moves when the
 * content arrives. A spinner, or a skeleton with the wrong number of boxes, produces a
 * layout jump that reads as a bug and undoes the reason for streaming at all.
 *
 * Both lists are small and fixed (9 works, 14 entries), so `cards` is passed rather than
 * guessed — `ProjectsScreenSkeleton` renders one screenful of 76 because the rest are
 * below the fold, and these two have no fold.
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
        <div className="grid">
          {Array.from({ length: cards }, (_, i) => (
            /* The card's own split (prompt 18): the text half first — a title, three facts
               one a line, the blurb under them — then the frame, `--card-split` apart. */
            <div key={i} className="grid grid-cols-2 items-start gap-x-[var(--card-split)]">
              <div>
                <Skeleton className="mb-3 h-3 w-2/3" />
                <Skeleton className="mb-2 h-2 w-1/2" />
                <Skeleton className="mb-2 h-2 w-2/5" />
                <Skeleton className="h-2 w-8" />
                <Skeleton className="mt-3 h-2 w-5/6" />
              </div>
              {/* 8:5, the shipped placeholder's shape (prompt 18): most cards show it, and a
                  frame follows its picture now rather than being a fixed 4:3. */}
              <Skeleton className="aspect-[8/5] w-full" />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
