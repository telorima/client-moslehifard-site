// @vitest-environment jsdom
/**
 * The two properties that make a second visit to the index work, pinned.
 *
 * ─── WHAT THIS FILE EXISTS TO STOP HAPPENING AGAIN (prompt 13) ────────────────────
 * Reported as "the five columns go dead after you navigate back to the index": from
 * `/en/projects`, clicking the wordmark returned to `/en` with the columns rendered and
 * neither hoverable nor clickable, cured only by a full reload.
 *
 * The cause was not the transition and not the router. `runOpen` writes `is-active` onto
 * the column it opens and `inert` onto the other four, and `destroy()` reversed neither —
 * on the assumption, stated in this module and in `ShellTransition`, that leaving the index
 * unmounts those elements. It does not: the App Router keeps a visited segment MOUNTED AND
 * HIDDEN, so the five `.col` nodes survive the round trip and come back still marked. An
 * `inert` element receives no pointer event, no hover and no focus.
 *
 * So the assertions here are about STATE, not about timing: after `open()` and `destroy()`
 * the document must look the way a fresh load would leave it, and a shell built over a
 * replaced `#cols` must be bound to the new elements rather than to the ones it captured.
 * Both are the kind of thing a "simplification" of `destroy()` silently undoes.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createShell, type ShellApi, type ShellOptions } from '../shell';

/**
 * jsdom has neither WAAPI nor `ResizeObserver`, and `createShell` uses both on
 * construction. These are the smallest stand-ins that let the real module run: `animate`
 * has to return something with a settling `finished`, because `anim.ts` races it.
 */
const animations: Animation[] = [];
/** What each stubbed `animate` call was given, so a test can read a drift's direction. */
const calls: { el: Element; keyframes: unknown }[] = [];

function installDomStubs(): void {
  vi.stubGlobal(
    'ResizeObserver',
    class {
      observe(): void {}
      unobserve(): void {}
      disconnect(): void {}
    },
  );
  // jsdom lays nothing out, so every box is 0 × 0. A column gets a box (prompt 45: five equal
  // full-height columns side by side, as at 1280 × 720), and so does each hairline on the
  // title line, so the rail's line and the siblings' drift are computed from real geometry and
  // their writes are exercised.
  const realRect = Element.prototype.getBoundingClientRect;
  vi.spyOn(Element.prototype, 'getBoundingClientRect').mockImplementation(function (this: Element) {
    const i = Number((this.closest('.col') as HTMLElement | null)?.dataset.i ?? 0);
    if (this.classList.contains('col')) {
      return DOMRect.fromRect({ x: 122 + i * 207, y: 108, width: 207, height: 562 });
    }
    if (this.classList.contains('col__line')) {
      return DOMRect.fromRect({ x: 230 + i * 207, y: 389, width: 80, height: 1 });
    }
    return realRect.call(this);
  });
  Element.prototype.animate = function animateStub(this: Element, keyframes: unknown): Animation {
    calls.push({ el: this, keyframes });
    const animation = {
      finished: Promise.resolve(),
      cancel: vi.fn(),
      finish: vi.fn(),
    } as unknown as Animation;
    animations.push(animation);
    return animation;
  } as unknown as Element['animate'];
}

/** The index markup `ColumnShell` renders, reduced to what the shell addresses by name. */
const IDS = ['projects', 'design', 'media', 'studio', 'contact'] as const;

function columnsMarkup(): string {
  return IDS.map(
    (id, i) => `
      <section class="col" data-id="${id}" data-i="${i}">
        <i class="col__rule"></i>
        <div class="col__art"><img class="col__photo" alt="" /><span class="col__glass"></span></div>
        <h2 class="col__title">
          <a class="col__hit" href="/en/${id}" data-open="${id}"><span class="ch">A</span></a>
          <i class="col__line" aria-hidden="true"></i>
        </h2>
      </section>`,
  ).join('');
}

function mountDocument(): void {
  document.body.innerHTML = `
    <div class="stage" id="stage">
      <header class="masthead">
        <a id="home" href="/en">KAVAN</a>
        <div class="marks"><i class="mark"></i><i class="mark"></i></div>
      </header>
      <div class="home-backdrop" aria-hidden="true"></div>
      <nav class="cols" id="cols">${columnsMarkup()}</nav>
      <i class="wipe" id="wipe"></i>
    </div>`;
}

const options = (overrides: Partial<ShellOptions> = {}): ShellOptions => ({
  mountPanel: () => {},
  unmountPanel: () => {},
  nav: () => [],
  t: () => '',
  isRTL: () => false,
  ...overrides,
});

const columns = (): HTMLElement[] => [...document.querySelectorAll<HTMLElement>('.col')];
const inertIds = (): string[] =>
  columns()
    .filter(col => col.hasAttribute('inert'))
    .map(col => col.dataset.id ?? '');

/** The transition awaits real timers; run it to completion rather than sampling it. */
async function settle(shell: ShellApi): Promise<void> {
  await vi.waitFor(() => expect(shell.busy).toBe(false), { timeout: 5000, interval: 20 });
}

beforeEach(() => {
  animations.length = 0;
  calls.length = 0;
  installDomStubs();
  mountDocument();
});

afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
  document.body.innerHTML = '';
});

describe('destroy() leaves the document as a fresh load would', () => {
  it('takes `inert` back off every column it collapsed', async () => {
    const shell = createShell(options());

    shell.open('projects');
    await settle(shell);
    // The precondition: this is the state the bug left behind.
    expect(inertIds()).toEqual(['design', 'media', 'studio', 'contact']);

    shell.destroy();

    expect(inertIds()).toEqual([]);
  });

  it('takes `is-active` off the column it opened', async () => {
    const shell = createShell(options());

    shell.open('media');
    await settle(shell);
    expect(document.querySelector('.col.is-active')?.getAttribute('data-id')).toBe('media');

    shell.destroy();

    expect(document.querySelector('.col.is-active')).toBeNull();
  });

  it('clears the hover state and the inline rule colour it painted', () => {
    const shell = createShell(options());
    const col = columns()[0];

    col.dispatchEvent(new Event('pointerover', { bubbles: true }));
    expect(col.classList.contains('is-hover')).toBe(true);
    expect(col.querySelector<HTMLElement>('.col__rule')?.style.background).not.toBe('');

    shell.destroy();

    expect(col.classList.contains('is-hover')).toBe(false);
    expect(col.querySelector<HTMLElement>('.col__rule')?.style.background).toBe('');
  });

  it('cancels the forwards-filled mark animations it started on the masthead', async () => {
    const shell = createShell(options());

    shell.open('studio');
    await settle(shell);
    expect(animations.length).toBeGreaterThan(0);

    shell.destroy();

    // The marks live in the LAYOUT and outlive the shell; a forwards fill left running is
    // this shell still asserting a position `MarkStepper` now owns.
    const marks = [...document.querySelectorAll<HTMLElement>('.mark')];
    expect(marks.every(mark => mark.style.opacity === '')).toBe(true);
  });

  it('does NOT touch `is-open` on #stage — Stage renders that from the pathname', async () => {
    const shell = createShell(options());
    const stage = document.getElementById('stage') as HTMLElement;

    shell.open('projects');
    await settle(shell);
    expect(stage.classList.contains('is-open')).toBe(true);

    shell.destroy();

    /**
     * One owner per class. `Stage.tsx` renders `is-open` from the pathname and React only
     * rewrites `className` when its own prop changed — so a removal here would strip a
     * class React still believes it wrote, and the section route would lose its chrome
     * with nothing able to put it back. See `Stage.tsx`'s header.
     */
    expect(stage.classList.contains('is-open')).toBe(true);
  });
});

describe('a shell built over a replaced #cols binds to the NEW elements', () => {
  it('opens a column in the replacement subtree, not the captured one', async () => {
    const first = createShell(options());
    first.destroy();

    // What a re-render produces: the same ids, different nodes.
    const wrap = document.getElementById('cols') as HTMLElement;
    wrap.innerHTML = columnsMarkup();

    const onChange = vi.fn();
    const second = createShell(options({ onChange }));

    const hit = wrap.querySelector<HTMLElement>('.col[data-id="design"] .col__hit');
    hit?.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true }));
    await settle(second);

    expect(onChange).toHaveBeenCalledWith({ id: 'design', push: true });
    expect(wrap.querySelector('.col.is-active')?.getAttribute('data-id')).toBe('design');

    second.destroy();
  });
});

describe('a click either navigates or does not preventDefault — never both', () => {
  it('prevents the anchor and navigates itself for a column it owns', async () => {
    const onChange = vi.fn();
    const shell = createShell(options({ onChange }));

    const event = new MouseEvent('click', { bubbles: true, cancelable: true });
    document.querySelector('.col[data-id="contact"] .col__hit')?.dispatchEvent(event);

    expect(event.defaultPrevented).toBe(true);
    await settle(shell);
    expect(onChange).toHaveBeenCalledWith({ id: 'contact', push: true });
  });

  it('leaves the anchor alone when there is no such column', () => {
    createShell(options());

    // `go()` returns at its first line for an id `byId` does not hold. Preventing the
    // click first would turn a real link into a dead one, with no error anywhere.
    const stray = document.createElement('a');
    stray.className = 'col__hit';
    stray.href = '/en/nowhere';
    stray.dataset.open = 'nowhere';
    document.getElementById('cols')?.append(stray);

    /**
     * Read the verdict at `document`, which bubbles AFTER `#cols` where the shell listens,
     * and stop it there so jsdom does not try to follow the href it just proved is live.
     */
    let preventedByTheShell: boolean | null = null;
    document.addEventListener(
      'click',
      e => {
        preventedByTheShell = e.defaultPrevented;
        e.preventDefault();
      },
      { once: true },
    );

    stray.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true }));

    expect(preventedByTheShell).toBe(false);
  });
});

describe('the rail motion leaves nothing behind (prompt 43; columns again since prompt 45)', () => {
  /**
   * The App Router keeps the index MOUNTED AND HIDDEN across a navigation (see the first
   * block). The rail folds the photograph shut with a clip-path and drifts the sibling titles
   * (and their hairlines, inside them); a value left inline on any of them would come back
   * with the index on Back — the photograph still folded, a title or a line out of place.
   */
  const leftovers = (): string[] => {
    const els = [
      document.querySelector<HTMLElement>('.home-backdrop'),
      document.getElementById('wipe'),
      ...document.querySelectorAll<HTMLElement>('.col__art'),
      ...document.querySelectorAll<HTMLElement>('.col__title'),
      ...document.querySelectorAll<HTMLElement>('.col__line'),
    ].filter((el): el is HTMLElement => el !== null);
    return els.flatMap(el =>
      (['clipPath', 'transform', 'opacity', 'transformOrigin'] as const)
        .filter(prop => el.style[prop] !== '')
        .map(prop => `${el.id || el.className}.${prop}=${el.style[prop]}`),
    );
  };

  it('open, then destroy: no inline clip-path, transform or opacity on the photo, rail or titles', async () => {
    const shell = createShell(options());

    shell.open('media');
    await settle(shell);
    shell.destroy();

    expect(leftovers()).toEqual([]);
  });

  it('destroyed MID-FLIGHT: the rail stops writing and everything is still clean', async () => {
    const shell = createShell(options());

    shell.open('projects');
    // The rail has started (its first inline values are on #wipe) but not finished.
    await vi.waitFor(() => expect(document.getElementById('wipe')?.style.opacity).toBe('1'));
    shell.destroy();
    await new Promise(res => setTimeout(res, 400));

    expect(leftovers()).toEqual([]);
  });

  it('drifted the sibling titles toward the opened column, along the INLINE axis', async () => {
    const shell = createShell(options());
    const before = animations.length;

    shell.open('media');
    await settle(shell);

    // The rail's three steps, the fold and four drifting titles at least.
    expect(animations.length - before).toBeGreaterThanOrEqual(8);
    // Each sibling's drift ends at translate3d(dx, 0, 0): +6px from the left of Media, -6px
    // from its right (prompt 45; prompt 44's rows drifted along the block axis).
    const drift = (id: string): string | undefined => {
      const title = document.querySelector(`.col[data-id='${id}'] .col__title`);
      const call = calls.find(c => c.el === title && Array.isArray(c.keyframes));
      return (call?.keyframes as { transform: string }[] | undefined)?.at(-1)?.transform;
    };
    expect(drift('projects')).toBe('translate3d(6px,0,0)');
    expect(drift('design')).toBe('translate3d(6px,0,0)');
    expect(drift('studio')).toBe('translate3d(-6px,0,0)');
    expect(drift('contact')).toBe('translate3d(-6px,0,0)');
    shell.destroy();
  });

  it('stands the rail up on the title line, read from a drawn hairline', async () => {
    const shell = createShell(options());
    shell.open('contact');
    const wipe = document.getElementById('wipe');
    await vi.waitFor(() => expect(wipe?.style.opacity).toBe('1'));
    // The hairlines' centre (389.5), for Contact too, whose own column draws none.
    expect(wipe?.style.transform).toContain('translate3d(0,389.5px,0)');
    shell.destroy();
  });

  it('hover a column, then open it: after destroy nothing is inline on its picture, rail, lines or photo', async () => {
    const shell = createShell(options());
    const col = columns()[2];
    col.dispatchEvent(new Event('pointerover', { bubbles: true }));
    expect(col.classList.contains('is-hover')).toBe(true);

    shell.open('media');
    await settle(shell);
    shell.destroy();

    expect(leftovers()).toEqual([]);
    expect(col.classList.contains('is-hover')).toBe(false);
  });
});

describe('one column is lit at a time (prompt 43; columns again since prompt 45)', () => {
  const lit = (): string[] =>
    columns()
      .filter(col => col.classList.contains('is-hover'))
      .map(col => col.dataset.id ?? '');
  const over = (target: Element, related: Element | null = null): void => {
    target.dispatchEvent(new MouseEvent('pointerover', { bubbles: true, relatedTarget: related }));
  };
  const out = (target: Element, related: Element | null): void => {
    target.dispatchEvent(new MouseEvent('pointerout', { bubbles: true, relatedTarget: related }));
  };

  it('lights one column at a time', () => {
    const shell = createShell(options());
    over(columns()[0]);
    over(columns()[2], columns()[0]);
    expect(lit()).toEqual(['media']);
    shell.destroy();
  });

  it('puts the light out when the pointer leaves the column', () => {
    const shell = createShell(options());
    over(columns()[4]);
    out(columns()[4], document.body);
    expect(lit()).toEqual([]);
    shell.destroy();
  });
});

describe('the arrow keys move along the row by visual direction (prompt 45)', () => {
  const focusedId = (): string | undefined =>
    (document.activeElement?.closest('.col') as HTMLElement | null)?.dataset.id;
  const press = (key: string): void => {
    window.dispatchEvent(new KeyboardEvent('keydown', { key }));
  };

  for (const rtl of [false, true]) {
    const next = rtl ? 'ArrowLeft' : 'ArrowRight';
    const prev = rtl ? 'ArrowRight' : 'ArrowLeft';
    it(`${next} and Down go to the next section, ${prev} and Up to the previous (${rtl ? '/fa' : '/en'})`, () => {
      const shell = createShell(options({ isRTL: () => rtl }));
      columns()[1].querySelector<HTMLElement>('.col__hit')?.focus();

      press(next);
      expect(focusedId()).toBe('media');
      press('ArrowDown');
      expect(focusedId()).toBe('studio');
      press(prev);
      expect(focusedId()).toBe('media');
      press('ArrowUp');
      expect(focusedId()).toBe('design');
      shell.destroy();
    });
  }
});
