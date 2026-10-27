/**
 * The front page's crop geometry (prompt 41): `scripts/home-cards-geometry.mjs` mirrors the
 * shell's tokens and the cover mapping, and prompt 42 lines five crops up over the backdrop
 * with it. A wrong number here is a visible seam there, so the arithmetic is pinned.
 */
import { describe, expect, it } from 'vitest';
import {
  cardRects,
  coverMap,
  hoverBox,
  shellGeometry,
  toImage,
  viewportSweep,
} from '../home-cards-geometry.mjs';

const IW = 1364;
const IH = 768;

describe('home card geometry', () => {
  it('mirrors the shell tokens on both sides of 992px', () => {
    const wide = shellGeometry(1440, 900);
    expect(wide.stageX).toBeCloseTo(136.8, 10);
    expect(wide.head).toBeCloseTo(135, 10);
    expect(wide.foot).toBeCloseTo(63, 10);
    // The rem floors win on a short window: 4.5rem and 3rem.
    expect(shellGeometry(1440, 400)).toMatchObject({ head: 72, foot: 48 });
    const narrow = shellGeometry(991, 1000);
    expect(narrow.stageX).toBeCloseTo(79.28, 10);
    expect(narrow).toMatchObject({ head: 100, foot: 50 });
  });

  it('at 1364 × 768 the photograph is 1:1, and column 1 maps to 9.5% + 5% of a column', () => {
    const map = coverMap(1364, 768, IW, IH);
    expect(map).toEqual({ s: 1, ox: 0, oy: 0 });

    const stageX = 0.095 * 1364;
    const colW = (1364 - 2 * stageX) / 5;
    const box = toImage(hoverBox(1364, 768, 0), map);
    expect(box.x0).toBeCloseTo(stageX + 0.05 * colW, 10);
    expect(box.x1).toBeCloseTo(stageX + 0.95 * colW, 10);
    expect(box.y0).toBeCloseTo(0.15 * 768, 10);
    expect(box.y1).toBeCloseTo(768 - 0.07 * 768, 10);
  });

  it('keeps every sweep viewport between 0.55 and 2.4 wide-to-high, all above 860px', () => {
    const sweep = viewportSweep();
    expect(sweep.length).toBeGreaterThan(50);
    for (const { width, height } of sweep) {
      expect(width / height).toBeGreaterThanOrEqual(0.55);
      expect(width / height).toBeLessThanOrEqual(2.4);
      expect(width).toBeGreaterThan(860);
    }
  });

  it('a narrow portrait viewport maps inside the union a wide one is part of', () => {
    const rects = cardRects(IW, IH);
    for (const [vw, vh] of [
      [1024, 1600],
      [1920, 1080],
      [3440, 1440],
    ]) {
      const map = coverMap(vw, vh, IW, IH);
      for (let slot = 0; slot < 5; slot++) {
        const box = toImage(hoverBox(vw, vh, slot), map);
        const card = rects[slot];
        expect(box.x0).toBeGreaterThanOrEqual(card.x);
        expect(box.y0).toBeGreaterThanOrEqual(card.y);
        expect(box.x1).toBeLessThanOrEqual(card.x + card.w);
        expect(box.y1).toBeLessThanOrEqual(card.y + card.h);
      }
    }
  });

  it('clamps every crop to the image and keeps the five in left-to-right order', () => {
    const rects = cardRects(IW, IH);
    expect(rects).toHaveLength(5);
    for (const card of rects) {
      expect(card.x).toBeGreaterThanOrEqual(0);
      expect(card.y).toBeGreaterThanOrEqual(0);
      expect(card.x + card.w).toBeLessThanOrEqual(IW);
      expect(card.y + card.h).toBeLessThanOrEqual(IH);
      expect(Number.isInteger(card.x) && Number.isInteger(card.w)).toBe(true);
    }
    for (let slot = 1; slot < 5; slot++) {
      expect(rects[slot].x).toBeGreaterThan(rects[slot - 1].x);
    }
  });
});
