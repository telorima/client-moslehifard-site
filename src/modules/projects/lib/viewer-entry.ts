// src/modules/projects/lib/viewer-entry.ts
/**
 * The one-tab memory that a project was opened FROM THE LIST (prompt 32).
 *
 * From 80rem a project page is the image viewer, and closing the viewer leaves the page
 * (`ProjectViewerEntry`). Where it goes depends on how the visitor got there: from a card on
 * `/projects` in this tab, `router.back()` returns to the list with its filters and its
 * scroll as they were; from anywhere else — a shared link, a related-project link, a new
 * tab — there is no list behind it, so the entry replaces the page with `/projects`.
 *
 * `ProjectListMemory` writes the flag when a card is clicked at that width, and the entry
 * consumes (removes) it when the project page mounts. `sessionStorage`, not a cookie: it is
 * per tab, never sent to the server, and a page that reads no cookie stays prerendered.
 *
 * EVERY ACCESS IS WRAPPED. Storage throws in a private window or with site data blocked; a
 * blocked storage only means the flag is never seen, and the entry falls back to `replace`.
 */
const FROM_LIST_KEY = 'kavan.projects.fromList';

/** Remember that the next project page this tab shows was opened from the list. */
export function markFromList(): void {
  try {
    window.sessionStorage.setItem(FROM_LIST_KEY, '1');
  } catch {
    // Storage unavailable: the entry will replace() instead of going back. Nothing breaks.
  }
}

/** Read and remove the flag. `true` once per card click, `false` when storage is blocked. */
export function consumeFromList(): boolean {
  try {
    const set = window.sessionStorage.getItem(FROM_LIST_KEY) !== null;
    window.sessionStorage.removeItem(FROM_LIST_KEY);
    return set;
  } catch {
    return false;
  }
}
