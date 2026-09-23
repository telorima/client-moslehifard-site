/**
 * THE HEAD SCRIPT AND `resolveTheme` ARE ONE RULE WRITTEN TWICE.
 *
 * `THEME_SCRIPT` is a string the browser runs before React exists; `resolveTheme` is the
 * same decision as a function `ThemeSwitch` calls. Nothing but this file stops them
 * drifting, so every case below runs the STRING, in jsdom, and asserts it lands where the
 * function says it should.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { THEME_SCRIPT, THEME_STORAGE_KEY, readStoredTheme, resolveTheme } from '../theme-script';

const originalMatchMedia = window.matchMedia;

function osPrefersLight(light: boolean | 'unsupported') {
  if (light === 'unsupported') {
    // Assigning undefined is how a browser without matchMedia looks to the script.
    (window as { matchMedia?: typeof window.matchMedia }).matchMedia = undefined;
    return;
  }
  window.matchMedia = vi.fn((query: string) => ({
    matches: query === '(prefers-color-scheme: light)' ? light : false,
    media: query,
    onchange: null,
    addEventListener() {},
    removeEventListener() {},
    addListener() {},
    removeListener() {},
    dispatchEvent: () => false,
  })) as unknown as typeof window.matchMedia;
}

function runScript() {
  // The same thing the browser does with the inline <script>: evaluate it, once.
  new Function(THEME_SCRIPT)();
  return document.documentElement.dataset.theme;
}

beforeEach(() => {
  window.localStorage.clear();
  delete document.documentElement.dataset.theme;
});

afterEach(() => {
  window.matchMedia = originalMatchMedia;
  window.localStorage.clear();
  delete document.documentElement.dataset.theme;
});

describe('THEME_SCRIPT', () => {
  it.each([
    ['light', false, 'light'],
    ['dark', true, 'dark'],
    [null, true, 'light'],
    [null, false, 'dark'],
    ['sepia', true, 'light'],
    ['sepia', false, 'dark'],
  ] as const)(
    'stored %s, OS prefers light %s → %s, as resolveTheme says',
    (stored, light, expected) => {
      if (stored !== null) window.localStorage.setItem(THEME_STORAGE_KEY, stored);
      osPrefersLight(light);

      expect(runScript()).toBe(expected);
      expect(resolveTheme(stored, light)).toBe(expected);
    },
  );

  it('treats a THROWING storage (a private window) as "no choice" and follows the OS', () => {
    vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
      throw new DOMException('denied', 'SecurityError');
    });
    osPrefersLight(true);

    expect(runScript()).toBe('light');
    expect(readStoredTheme()).toBeNull();
  });

  it('falls back to dark, the default theme, where matchMedia does not exist', () => {
    osPrefersLight('unsupported');
    expect(runScript()).toBe('dark');
  });

  it('reads the one key the switch writes', () => {
    expect(THEME_SCRIPT).toContain(JSON.stringify(THEME_STORAGE_KEY));
  });
});
