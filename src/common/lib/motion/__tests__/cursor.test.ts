/**
 * `CursorHandle.suspend` (prompt 22): the photograph viewer hands the page the native
 * pointer back while it is open. Holds nest, and a release is idempotent, so a viewer that
 * closes twice, or two holders, cannot bring the custom cursor back early.
 */
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { initCursor, type CursorHandle } from '../cursor';

const originalMatchMedia = window.matchMedia;
let handle: CursorHandle;

beforeEach(() => {
  window.matchMedia = (query: string) =>
    ({ ...originalMatchMedia(query), matches: query === '(pointer: fine)' }) as MediaQueryList;
  document.body.innerHTML =
    '<div id="cursor"><span class="cursor__ring"></span><span class="cursor__dot"></span><span class="cursor__label"></span></div>';
  handle = initCursor();
});

afterEach(() => {
  handle.destroy();
  window.matchMedia = originalMatchMedia;
  document.body.innerHTML = '';
});

describe('initCursor().suspend', () => {
  const html = () => document.documentElement;
  const cursor = () => document.getElementById('cursor')!;
  const move = (x: number) =>
    window.dispatchEvent(new MouseEvent('pointermove', { clientX: x, clientY: x }));

  it('gives the native pointer back until the last hold is released', () => {
    expect(html()).toHaveClass('has-cursor');
    move(10);
    expect(cursor()).toHaveClass('is-live');

    const first = handle.suspend!();
    const second = handle.suspend!();
    expect(html()).not.toHaveClass('has-cursor');
    expect(cursor()).not.toHaveClass('is-live');

    // Moving while suspended shows nothing.
    move(20);
    expect(cursor()).not.toHaveClass('is-live');

    first();
    first();
    expect(html()).not.toHaveClass('has-cursor');
    second();
    expect(html()).toHaveClass('has-cursor');

    // Live again on the next move.
    move(30);
    expect(cursor()).toHaveClass('is-live');
  });

  it('does not bring the cursor back after it was destroyed', () => {
    const release = handle.suspend!();
    handle.destroy();
    release();
    expect(html()).not.toHaveClass('has-cursor');
  });
});
