/**
 * The masthead marks (prompt 38): on the index — no section open — EVERY mark is hidden, not
 * only the outer two prompt 20 dropped. ~~On a section route none is hidden and the active
 * step is full strength.~~ On a section route (prompt 39) the four inner dots show at CSS
 * strength, the 100% mark is hidden and the lead mark is the bar, at full strength.
 *
 * jsdom has no WAAPI and lays nothing out, so `animate` is stubbed and the marks' box is
 * given a width (`place()` returns early on a box narrower than a pixel).
 */
import { render } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { NAV } from '@/common/constants/site';
import { MarkStepper } from '../MarkStepper';

let pathname = '/en';
vi.mock('next/navigation', () => ({ usePathname: () => pathname }));

const realAnimate = Element.prototype.animate;
const realRect = Element.prototype.getBoundingClientRect;

beforeEach(() => {
  Element.prototype.animate = function animateStub(): Animation {
    return {
      finished: Promise.resolve(),
      cancel: vi.fn(),
      finish: vi.fn(),
    } as unknown as Animation;
  } as unknown as Element['animate'];
  Element.prototype.getBoundingClientRect = function rect(): DOMRect {
    return {
      width: 1000,
      height: 10,
      x: 0,
      y: 0,
      top: 0,
      left: 0,
      right: 1000,
      bottom: 10,
    } as DOMRect;
  };
});

afterEach(() => {
  Element.prototype.animate = realAnimate;
  Element.prototype.getBoundingClientRect = realRect;
});

function marks(container: HTMLElement): HTMLElement[] {
  return [...container.querySelectorAll<HTMLElement>('.mark')];
}

describe('MarkStepper', () => {
  it('hides every mark on the index', () => {
    pathname = '/en';
    const { container } = render(<MarkStepper isRTL={false} />);
    const all = marks(container);
    expect(all).toHaveLength(NAV.length + 1);
    for (const mark of all) expect(mark.style.opacity).toBe('0');
  });

  it('hides every mark on the Persian index too', () => {
    pathname = '/fa';
    const { container } = render(<MarkStepper isRTL />);
    for (const mark of marks(container)) expect(mark.style.opacity).toBe('0');
  });

  it('spreads the dots on a section route: inner four shown, 100% hidden, lead a bar', () => {
    for (const path of ['/en/projects', '/en/about', '/fa/contact']) {
      pathname = path;
      const { container, unmount } = render(<MarkStepper isRTL={path.startsWith('/fa')} />);
      const all = marks(container);
      expect(all[0].style.opacity).toBe('1');
      for (const k of [1, 2, 3, 4]) expect(all[k].style.opacity).toBe('');
      expect(all[NAV.length].style.opacity).toBe('0');
      unmount();
    }
  });

  it('shows the inner dots with no bar on a section route NAV does not list', () => {
    pathname = '/en/no-such-section';
    const { container } = render(<MarkStepper isRTL={false} />);
    const all = marks(container);
    expect(all[0].style.opacity).toBe('0');
    for (const k of [1, 2, 3, 4]) expect(all[k].style.opacity).toBe('');
    expect(all[NAV.length].style.opacity).toBe('0');
  });
});
