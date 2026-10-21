// @vitest-environment node
import { describe, expect, it } from 'vitest';
import { MARK_ACTIVE_SCALE, markTargets } from '../marks';

const COUNT = 6;
const WIDTH = 1000;
/** Where a mark at index `k` rests, from the `.marks` box's left edge. */
const rest = (k: number): number => (k / (COUNT - 1)) * WIDTH;

describe('markTargets', () => {
  it('hides every mark, on its resting position, when nothing is open (the index)', () => {
    const targets = markTargets(null, WIDTH, false, COUNT);
    expect(targets).toHaveLength(COUNT);
    expect(targets.every(t => t.x === 0 && t.s === 1 && t.opacity === '0')).toBe(true);
  });

  it('keeps the four inner marks on the inner column rules, HIDDEN (prompt 40)', () => {
    for (const isRTL of [false, true]) {
      for (const active of [0, 2, 4]) {
        const targets = markTargets(active, WIDTH, isRTL, COUNT);
        // Same resting x and s as prompt 39 — only the opacity changed, so bringing the
        // dots back is one value.
        for (const k of [1, 2, 3, 4]) expect(targets[k]).toEqual({ x: 0, s: 1, opacity: '0' });
      }
    }
  });

  it('shows exactly one mark on a section route, and it is the lead bar', () => {
    const shown = markTargets(1, WIDTH, false, COUNT).map(t => t.opacity);
    expect(shown).toEqual(['1', '0', '0', '0', '0', '0']);
  });

  it('hides the 100% mark, which sits on the masthead switches', () => {
    expect(markTargets(0, WIDTH, false, COUNT)[COUNT - 1]).toEqual({ x: 0, s: 1, opacity: '0' });
    expect(markTargets(4, WIDTH, true, COUNT)[COUNT - 1].opacity).toBe('0');
  });

  it('moves the lead to the centre of the active column as a full-strength bar', () => {
    const first = markTargets(0, WIDTH, false, COUNT)[0];
    expect(first).toEqual({ x: 100, s: MARK_ACTIVE_SCALE, opacity: '1' });
    const last = markTargets(4, WIDTH, false, COUNT)[0];
    expect(last.x).toBe(900);
    // Centre of a column = halfway between the two rules either side of it.
    expect(markTargets(2, WIDTH, false, COUNT)[0].x).toBe((rest(2) + rest(3)) / 2);
  });

  it('MIRRORS the active column under RTL', () => {
    // The marks are laid out left-to-right while the columns run right-to-left. Without the
    // mirror every Persian reader sees the bar over the wrong column — and it is correct for
    // the middle column, which is why it survives casual checking.
    expect(markTargets(0, WIDTH, true, COUNT)[0].x).toBe(900);
    expect(markTargets(4, WIDTH, true, COUNT)[0].x).toBe(100);
    // The centre column is its own mirror — the case that hides the bug.
    expect(markTargets(2, WIDTH, true, COUNT)[0].x).toBe(markTargets(2, WIDTH, false, COUNT)[0].x);
  });

  it('grows exactly one mark, and it is the lead', () => {
    const grown = markTargets(3, WIDTH, false, COUNT).filter(t => t.s !== 1);
    expect(grown).toHaveLength(1);
    expect(markTargets(3, WIDTH, false, COUNT)[0].s).toBe(MARK_ACTIVE_SCALE);
  });

  it('shows no dot and no bar on a section route with no current column', () => {
    const targets = markTargets(null, WIDTH, false, COUNT, true);
    expect(targets[0]).toEqual({ x: 0, s: 1, opacity: '0' });
    expect(targets.every(t => t.opacity === '0')).toBe(true);
  });
});
