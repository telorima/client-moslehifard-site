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

function installDomStubs(): void {
  vi.stubGlobal(
    'ResizeObserver',
    class {
      observe(): void {}
      unobserve(): void {}
      disconnect(): void {}
    },
  );
  // jsdom lays nothing out, so every box is 0 × 0 and the rail would find no hairline to
  // retract. A hairline gets a box, so the rail motion's writes onto it are exercised too.
  const realRect = Element.prototype.getBoundingClientRect;
  vi.spyOn(Element.prototype, 'getBoundingClientRect').mockImplementation(function (this: Element) {
    if (this.classList.contains('col__line')) {
      const i = Number(this.closest<HTMLElement>('.col')?.dataset.i ?? 0);
      return DOMRect.fromRect({ x: 100 + i * 150, y: 300, width: 80, height: 1 });
    }
    return realRect.call(this);
  });
  Element.prototype.animate = function animateStub(): Animation {
    const animation = {
      finished: Promise.resolve(),
      cancel: vi.fn(),
      finish: vi.fn(),
    } as unknown as Animation;
    animations.push(animation);
    return animation;
  } as unknown as Element['animate'];
}

/** The picture card at the row's end (prompt 43), reduced to its frame and one figure. */
const CARD =
  '<div class="home-card" aria-hidden="true"><figure class="home-card__pic"></figure></div>';

/** The index markup `ColumnShell` renders, reduced to what the shell addresses by name. */
const IDS = ['projects', 'design', 'media', 'studio', 'contact'] as const;

function columnsMarkup(): string {
  return (
    IDS.map(
      (id, i) => `
      <section class="col" data-id="${id}" data-i="${i}">
        <i class="col__rule"></i>
        <h2 class="col__title">
          <a class="col__hit" href="/en/${id}" data-open="${id}"><span class="ch">A</span></a>
          <i class="col__line" aria-hidden="true"></i>
        </h2>
      </section>`,
    ).join('') + CARD
  );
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

describe('the rail motion leaves nothing behind (prompt 43)', () => {
  /**
   * The App Router keeps the index MOUNTED AND HIDDEN across a navigation (see the first
   * block). The rail folds the photograph shut with a clip-path and retracts every hairline;
   * a value left inline on either would come back with the index on Back — the photograph
   * still folded, the lines still gone.
   */
  const leftovers = (): string[] => {
    const els = [
      document.querySelector<HTMLElement>('.home-backdrop'),
      document.getElementById('wipe'),
      ...document.querySelectorAll<HTMLElement>('.col__line'),
    ].filter((el): el is HTMLElement => el !== null);
    return els.flatMap(el =>
      (['clipPath', 'transform', 'opacity', 'transformOrigin'] as const)
        .filter(prop => el.style[prop] !== '')
        .map(prop => `${el.id || el.className}.${prop}=${el.style[prop]}`),
    );
  };

  it('open, then destroy: no inline clip-path, transform or opacity on the photo, rail or lines', async () => {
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

  it('retracted every hairline toward the opened title while it ran', async () => {
    const shell = createShell(options());
    const before = animations.length;

    shell.open('media');
    await settle(shell);

    // The rail's three steps, the fold, five hairlines and four drifting titles at least.
    expect(animations.length - before).toBeGreaterThanOrEqual(13);
    shell.destroy();
  });
});

describe('the picture card keeps its column lit (prompt 43)', () => {
  const card = (): HTMLElement => document.querySelector('.home-card') as HTMLElement;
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

  it('stays lit while the pointer moves onto the card, and goes out when it leaves the card', () => {
    const shell = createShell(options());
    const contact = columns()[4];
    over(contact);
    out(contact, card());
    expect(lit()).toEqual(['contact']);

    out(card(), document.body);
    expect(lit()).toEqual([]);
    shell.destroy();
  });

  it('hands the light to the column the pointer moves to from the card', () => {
    const shell = createShell(options());
    over(columns()[4]);
    out(columns()[4], card());
    out(card(), columns()[3]);
    over(columns()[3], card());
    expect(lit()).toEqual(['studio']);
    shell.destroy();
  });

  it('a click on the card opens the section it is showing', async () => {
    const onChange = vi.fn();
    const shell = createShell(options({ onChange }));
    over(columns()[1]);
    out(columns()[1], card());

    card().dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true }));
    await settle(shell);

    expect(onChange).toHaveBeenCalledWith({ id: 'design', push: true });
    shell.destroy();
  });
});

describe('the arrow keys move by visual direction (prompt 43)', () => {
  const focusedId = (): string | undefined =>
    (document.activeElement?.closest('.col') as HTMLElement | null)?.dataset.id;

  it('on /fa the row runs right to left, so ArrowLeft is the next section', () => {
    const shell = createShell(options({ isRTL: () => true }));
    columns()[1].querySelector<HTMLElement>('.col__hit')?.focus();

    window.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowLeft' }));
    expect(focusedId()).toBe('media');
    window.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight' }));
    expect(focusedId()).toBe('design');
    shell.destroy();
  });

  it('on /en ArrowRight is the next section', () => {
    const shell = createShell(options());
    columns()[1].querySelector<HTMLElement>('.col__hit')?.focus();

    window.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight' }));
    expect(focusedId()).toBe('media');
    shell.destroy();
  });
});
