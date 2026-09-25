/**
 * THE THEME BUTTON: one button over one attribute and one storage key (prompt 20).
 *
 * What is pinned here, and why each matters:
 *  - ONE button, not a group of two — the tab-shaped switch this replaced is gone;
 *  - its accessible name NAMES THE THEME IT SWITCHES TO, and flips after a press;
 *  - a press writes `data-theme` on <html> AND the storage key the head script reads, or
 *    the choice would not survive a reload;
 *  - the OS preference is followed only until the visitor chooses;
 *  - both locales' labels;
 *  - jest-axe is clean in both directions.
 * What jsdom cannot show — the two icons, the no-flash first paint, the prerendered pages —
 * was checked in a real browser and a production build; see AGENTS.md, prompt 20.
 */
import { act, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { axe } from 'jest-axe';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { THEME_STORAGE_KEY } from '@/common/lib/theme';
import { ThemeSwitch } from '../ThemeSwitch';

const EN = {
  label: 'Theme',
  labels: { toLight: 'Switch to light theme', toDark: 'Switch to dark theme' },
};
const FA = {
  label: 'پوسته',
  labels: { toLight: 'رفتن به پوستهٔ روشن', toDark: 'رفتن به پوستهٔ تیره' },
};

const originalMatchMedia = window.matchMedia;

/** A matchMedia whose `(prefers-color-scheme: light)` answer the test can change. */
function controllableOs(initiallyLight: boolean) {
  const listeners = new Set<(event: MediaQueryListEvent) => void>();
  let light = initiallyLight;
  window.matchMedia = vi.fn((query: string) => ({
    get matches() {
      return query === '(prefers-color-scheme: light)' && light;
    },
    media: query,
    onchange: null,
    addEventListener: (_: string, fn: (event: MediaQueryListEvent) => void) => listeners.add(fn),
    removeEventListener: (_: string, fn: (event: MediaQueryListEvent) => void) =>
      listeners.delete(fn),
    addListener() {},
    removeListener() {},
    dispatchEvent: () => false,
  })) as unknown as typeof window.matchMedia;
  return (nextLight: boolean) => {
    light = nextLight;
    act(() => {
      listeners.forEach(fn => fn({ matches: nextLight } as MediaQueryListEvent));
    });
  };
}

beforeEach(() => {
  window.localStorage.clear();
  // What the head script leaves behind for a first-time visitor on a dark OS.
  document.documentElement.dataset.theme = 'dark';
});

afterEach(() => {
  window.matchMedia = originalMatchMedia;
  window.localStorage.clear();
  delete document.documentElement.dataset.theme;
  document.documentElement.removeAttribute('dir');
});

describe('ThemeSwitch', () => {
  it('is a single button, named for the theme it switches to', () => {
    render(<ThemeSwitch {...EN} />);

    expect(screen.queryByRole('group')).toBeNull();
    expect(screen.queryByRole('tablist')).toBeNull();
    expect(screen.queryAllByRole('button')).toHaveLength(1);

    // The stored theme is dark, so pressing goes light.
    expect(screen.getByRole('button', { name: 'Switch to light theme' })).toBeInTheDocument();
  });

  it('writes the attribute and the storage key on press, and the name flips', async () => {
    const user = userEvent.setup();
    render(<ThemeSwitch {...EN} />);

    await user.click(screen.getByRole('button', { name: 'Switch to light theme' }));

    expect(document.documentElement.dataset.theme).toBe('light');
    expect(window.localStorage.getItem(THEME_STORAGE_KEY)).toBe('light');
    await waitFor(() =>
      expect(screen.getByRole('button', { name: 'Switch to dark theme' })).toBeInTheDocument(),
    );

    await user.click(screen.getByRole('button', { name: 'Switch to dark theme' }));
    expect(document.documentElement.dataset.theme).toBe('dark');
    expect(window.localStorage.getItem(THEME_STORAGE_KEY)).toBe('dark');
    await waitFor(() =>
      expect(screen.getByRole('button', { name: 'Switch to light theme' })).toBeInTheDocument(),
    );
  });

  it('follows the OS until the visitor chooses, and ignores it after', async () => {
    const setOsLight = controllableOs(false);
    const user = userEvent.setup();
    render(<ThemeSwitch {...EN} />);

    setOsLight(true);
    expect(document.documentElement.dataset.theme).toBe('light');

    // The name depends on `current`, read through the MutationObserver subscription, which
    // notifies asynchronously — unlike the old two-segment switch, where both labels were
    // always present regardless of which was current.
    await user.click(await screen.findByRole('button', { name: 'Switch to dark theme' }));
    setOsLight(false);
    setOsLight(true);
    expect(document.documentElement.dataset.theme).toBe('dark');
  });

  it('re-applies the theme when the attribute is missing at mount (the dev remount)', () => {
    delete document.documentElement.dataset.theme;
    window.localStorage.setItem(THEME_STORAGE_KEY, 'light');
    render(<ThemeSwitch {...EN} />);
    expect(document.documentElement.dataset.theme).toBe('light');
  });

  it('has no axe violations', async () => {
    const { container } = render(<ThemeSwitch {...EN} />);
    expect(await axe(container)).toHaveNoViolations();
  });

  it('has no axe violations in Persian, right to left, and names itself in Persian', async () => {
    document.documentElement.setAttribute('dir', 'rtl');
    const { container } = render(<ThemeSwitch {...FA} className="ms-auto" />);

    // The stored theme is still dark (set in `beforeEach`), so pressing goes light.
    expect(screen.getByRole('button', { name: 'رفتن به پوستهٔ روشن' })).toBeInTheDocument();
    // Placed with a LOGICAL margin, so it sits at the row's end in both directions.
    expect(container.querySelector('.theme-switch')?.className).toContain('ms-auto');
    expect(container.querySelector('.theme-switch')?.className).not.toMatch(/\bm[lr]-auto\b/);
    expect(await axe(container)).toHaveNoViolations();
  });
});
