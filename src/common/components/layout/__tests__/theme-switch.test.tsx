/**
 * THE THEME SWITCH: two toggle buttons over one attribute and one storage key.
 *
 * What is pinned here, and why each matters:
 *  - they are BUTTONS with `aria-pressed`, in a named group — not links, not a tablist;
 *  - a press writes `data-theme` on <html> AND the storage key the head script reads, or
 *    the choice would not survive a reload;
 *  - the OS preference is followed only until the visitor chooses;
 *  - jest-axe is clean in both directions.
 * What jsdom cannot show — the colours, the no-flash first paint, the prerendered pages —
 * was checked in a real browser and a production build; see AGENTS.md, prompt 17.
 */
import { act, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { axe } from 'jest-axe';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { THEME_STORAGE_KEY } from '@/common/lib/theme';
import { ThemeSwitch } from '../ThemeSwitch';

const EN = { label: 'Theme', labels: { light: 'Light', dark: 'Dark' } };
const FA = { label: 'پوسته', labels: { light: 'روشن', dark: 'تیره' } };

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
  it('is a named group of two toggle buttons, the current theme pressed', () => {
    render(<ThemeSwitch {...EN} />);

    expect(screen.getByRole('group', { name: 'Theme' })).toBeInTheDocument();
    expect(screen.queryByRole('tablist')).toBeNull();
    expect(screen.queryByRole('link')).toBeNull();

    const light = screen.getByRole('button', { name: 'Light' });
    const dark = screen.getByRole('button', { name: 'Dark' });
    expect(light).toHaveAttribute('aria-pressed', 'false');
    expect(dark).toHaveAttribute('aria-pressed', 'true');
    // Pressed, not current: a theme is not a page you are on.
    expect(dark).not.toHaveAttribute('aria-current');
  });

  it('fills the pressed segment, on the span that paints', () => {
    render(<ThemeSwitch {...EN} />);
    const dark = screen.getByRole('button', { name: 'Dark' });
    expect(dark.parentElement?.className).toContain('bg-a-1');
    expect(screen.getByRole('button', { name: 'Light' }).parentElement?.className).not.toContain(
      'bg-a-1',
    );
  });

  it('writes the attribute and the storage key on press, and follows it', async () => {
    const user = userEvent.setup();
    render(<ThemeSwitch {...EN} />);

    await user.click(screen.getByRole('button', { name: 'Light' }));

    expect(document.documentElement.dataset.theme).toBe('light');
    expect(window.localStorage.getItem(THEME_STORAGE_KEY)).toBe('light');
    await waitFor(() =>
      expect(screen.getByRole('button', { name: 'Light' })).toHaveAttribute('aria-pressed', 'true'),
    );
    expect(screen.getByRole('button', { name: 'Dark' })).toHaveAttribute('aria-pressed', 'false');

    await user.click(screen.getByRole('button', { name: 'Dark' }));
    expect(document.documentElement.dataset.theme).toBe('dark');
    expect(window.localStorage.getItem(THEME_STORAGE_KEY)).toBe('dark');
  });

  it('follows the OS until the visitor chooses, and ignores it after', async () => {
    const setOsLight = controllableOs(false);
    const user = userEvent.setup();
    render(<ThemeSwitch {...EN} />);

    setOsLight(true);
    expect(document.documentElement.dataset.theme).toBe('light');

    await user.click(screen.getByRole('button', { name: 'Dark' }));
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

    expect(screen.getByRole('group', { name: 'پوسته' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'تیره' })).toHaveAttribute('aria-pressed', 'true');
    // Placed with a LOGICAL margin, so it sits at the row's end in both directions.
    expect(screen.getByRole('group').className).toContain('ms-auto');
    expect(screen.getByRole('group').className).not.toMatch(/\bm[lr]-auto\b/);
    expect(await axe(container)).toHaveNoViolations();
  });
});
