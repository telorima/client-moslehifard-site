/**
 * The project page's desktop viewer entry (prompt 32).
 *
 *  - At the sidebar's width (`LIGHTBOX_SIDE_QUERY`) it opens the viewer on the first
 *    photograph as the page mounts; below it, it opens nothing.
 *  - Closing the viewer leaves the page: BACK when a card on the list set the flag in this
 *    tab, REPLACE with the list's URL when not.
 *  - Hidden by Activity (browser Back while open), the viewer closes WITHOUT a navigation;
 *    shown again, exactly one viewer opens.
 *  - `ProjectListMemory`: the list sets the flag only for a plain card click at that width,
 *    and keeps its scroll across Activity.
 */
import { act, render, screen, waitFor, waitForElementToBeRemoved } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Activity, type ReactNode } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { LIGHTBOX_SIDE_QUERY, LightboxGroup, LightboxTrigger } from '@/common/components/lightbox';
import { markFromList } from '../../lib/viewer-entry';
import { ProjectListMemory } from '../ProjectListMemory';
import { ProjectViewerEntry } from '../ProjectViewerEntry';

const router = vi.hoisted(() => ({ back: vi.fn(), replace: vi.fn() }));
// The rest of the module is real: the lightbox's rail (prompt 33) imports next-intl's
// navigation, which reads more of `next/navigation` than the router.
vi.mock('next/navigation', async importOriginal => ({
  ...(await importOriginal<typeof import('next/navigation')>()),
  useRouter: () => router,
}));

const originalMatchMedia = window.matchMedia;
function widthIsDesktop(desktop: boolean) {
  window.matchMedia = (query: string) =>
    ({
      ...originalMatchMedia(query),
      matches: desktop && query === LIGHTBOX_SIDE_QUERY,
    }) as MediaQueryList;
}

function Photo({ src, alt }: { src: string; alt: string }) {
  return (
    <LightboxTrigger src={src} alt={alt}>
      {/* eslint-disable-next-line @next/next/no-img-element -- test stand-in for next/image */}
      <img src={src} alt={alt} />
    </LightboxTrigger>
  );
}

/** A project page as `ProjectDetail` assembles it: its photographs, then the entry. */
function Page({ mode = 'visible' }: { mode?: 'visible' | 'hidden' }) {
  return (
    <Activity mode={mode}>
      <article>
        <Photo src="/cover.webp" alt="Cover" />
        <Photo src="/g1.webp" alt="Gallery one" />
        <ProjectViewerEntry listHref="/en/projects" />
      </article>
    </Activity>
  );
}

function inGroup(children: ReactNode) {
  return <LightboxGroup>{children}</LightboxGroup>;
}

beforeEach(() => {
  router.back.mockClear();
  router.replace.mockClear();
  window.sessionStorage.clear();
});
afterEach(() => {
  window.matchMedia = originalMatchMedia;
});

describe('ProjectViewerEntry', () => {
  it('opens the viewer on the first photograph at the sidebar width', async () => {
    widthIsDesktop(true);
    render(inGroup(<Page />));
    const dialog = await screen.findByRole('dialog');
    expect(dialog.querySelector('[aria-label="1 of 2"]')).not.toBeNull();
    expect(document.querySelector('.lbx-head')).toHaveTextContent('1 of 2 - Cover');
  });

  it('opens nothing below it', async () => {
    widthIsDesktop(false);
    render(inGroup(<Page />));
    // Long enough for every retry `openFirst` would have made.
    await new Promise(resolve => setTimeout(resolve, 300));
    expect(screen.queryByRole('dialog')).toBeNull();
  });

  it('goes BACK on close when the list set the flag in this tab', async () => {
    widthIsDesktop(true);
    markFromList();
    const user = userEvent.setup();
    render(inGroup(<Page />));
    await screen.findByRole('dialog');

    await user.click(screen.getByRole('button', { name: 'Close' }));
    await waitForElementToBeRemoved(() => screen.queryByRole('dialog'));
    expect(router.back).toHaveBeenCalledTimes(1);
    expect(router.replace).not.toHaveBeenCalled();
    // Consumed: the next project this tab opens from elsewhere does not inherit it.
    expect(window.sessionStorage.length).toBe(0);
  });

  it('REPLACES the page with the list on close when it was reached directly', async () => {
    widthIsDesktop(true);
    const user = userEvent.setup();
    render(inGroup(<Page />));
    await screen.findByRole('dialog');

    await user.keyboard('{Escape}');
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
    expect(router.replace).toHaveBeenCalledWith('/en/projects');
    expect(router.back).not.toHaveBeenCalled();
  });

  it('closes without navigating when Activity hides the page, and opens ONE viewer again', async () => {
    widthIsDesktop(true);
    markFromList();
    const { rerender } = render(inGroup(<Page />));
    await screen.findByRole('dialog');

    // Browser Back while the viewer is open: the page is hidden, not unmounted.
    rerender(inGroup(<Page mode="hidden" />));
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
    expect(router.back).not.toHaveBeenCalled();
    expect(router.replace).not.toHaveBeenCalled();

    // Forward: the same page is shown again, and one viewer opens on it.
    rerender(inGroup(<Page />));
    await screen.findByRole('dialog');
    expect(screen.getAllByRole('dialog')).toHaveLength(1);

    // The flag was consumed on the first mount, but the ref Activity kept still knows the
    // list is behind this page: closing goes back, not to a fresh copy of the list.
    const user = userEvent.setup();
    await user.click(screen.getByRole('button', { name: 'Close' }));
    await waitForElementToBeRemoved(() => screen.queryByRole('dialog'));
    expect(router.back).toHaveBeenCalledTimes(1);
  });
});

describe('ProjectListMemory', () => {
  function List() {
    return (
      <div id="projects-grid">
        <a className="card" href="#adib-apartment" onClick={e => e.preventDefault()}>
          Adib Apartment
        </a>
        <ProjectListMemory gridId="projects-grid" />
      </div>
    );
  }

  it('sets the flag on a plain click of a card at the sidebar width', async () => {
    widthIsDesktop(true);
    const user = userEvent.setup();
    render(<List />);
    await user.click(screen.getByRole('link', { name: 'Adib Apartment' }));
    expect(window.sessionStorage.length).toBe(1);
  });

  it('sets nothing below it, or for a modified click that opens another tab', async () => {
    const user = userEvent.setup();
    widthIsDesktop(false);
    render(<List />);
    await user.click(screen.getByRole('link', { name: 'Adib Apartment' }));
    expect(window.sessionStorage.length).toBe(0);

    widthIsDesktop(true);
    await user.keyboard('{Control>}');
    await user.click(screen.getByRole('link', { name: 'Adib Apartment' }));
    await user.keyboard('{/Control}');
    expect(window.sessionStorage.length).toBe(0);
  });

  it('puts the list back where it was when Activity shows it again', () => {
    function Screen({ mode }: { mode: 'visible' | 'hidden' }) {
      return (
        <Activity mode={mode}>
          <div className="route__main">
            <div id="projects-grid" />
            <ProjectListMemory gridId="projects-grid" />
          </div>
        </Activity>
      );
    }
    const { rerender, container } = render(<Screen mode="visible" />);
    const host = container.querySelector<HTMLElement>('.route__main')!;
    host.scrollTop = 600;

    rerender(<Screen mode="hidden" />);
    // What the browser does to a `display: none` scroller on a second round trip.
    host.scrollTop = 0;
    rerender(<Screen mode="visible" />);
    expect(host.scrollTop).toBe(600);
  });

  it('survives a storage that throws', () => {
    const setItem = vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new Error('blocked');
    });
    expect(() => act(() => markFromList())).not.toThrow();
    setItem.mockRestore();
  });
});
