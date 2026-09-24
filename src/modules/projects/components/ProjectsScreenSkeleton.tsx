// src/modules/projects/components/ProjectsScreenSkeleton.tsx
/**
 * The projects index, shape-accurate and empty.
 *
 * SHAPE-ACCURATE is the requirement, not "a loading indicator": the fallback has the same
 * rail, the same grid, the same card count and the same text | picture split as the real
 * screen, so when the content arrives nothing moves. A spinner — or a skeleton with the wrong
 * number of boxes — produces a layout jump that reads as a bug and undoes the reason for
 * streaming in the first place.
 *
 * It lives beside the screen it stands in for, and is exported from the same barrel, so
 * the two change together. A skeleton parked in `app/` drifts from its component inside a
 * month.
 */
import { Skeleton } from '@/common/components/loader';

/** One screenful, matching `EAGER` in `CardReveal`. Below the fold nothing is visible. */
const CARDS = 12;
const GROUPS = 4;

export function ProjectsScreenSkeleton() {
  return (
    <div className="route" aria-hidden="true">
      <div className="route__rail">
        <Skeleton className="mb-4 h-3 w-24" />
        {Array.from({ length: GROUPS }, (_, i) => (
          <Skeleton key={i} className="mb-5 h-8 w-full" />
        ))}
      </div>

      <div className="route__main">
        <div className="grid">
          {Array.from({ length: CARDS }, (_, i) => (
            /* The card's own split (prompt 18): the text half first — a title and the four
               facts, one a line — then the frame, `--card-split` apart, so the row heights
               are settled before a single photograph exists. */
            <div key={i} className="grid grid-cols-2 items-start gap-x-[var(--card-split)]">
              <div>
                <Skeleton className="mb-3 h-3 w-2/3" />
                <Skeleton className="mb-2 h-2 w-1/2" />
                <Skeleton className="mb-2 h-2 w-2/5" />
                <Skeleton className="mb-2 h-2 w-1/3" />
                <Skeleton className="h-2 w-8" />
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
