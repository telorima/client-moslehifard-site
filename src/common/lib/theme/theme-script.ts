// src/common/lib/theme/theme-script.ts
/**
 * THE THEME, DECIDED BEFORE FIRST PAINT — and the one place its storage key is spelled.
 *
 * The public site has a light and a dark theme (prompt 17). The theme is an attribute on
 * `<html>`, `data-theme="light" | "dark"`, and CSS keys ONLY on `[data-theme="light"]`:
 * dark is the `:root` default, and no stylesheet contains a `prefers-color-scheme` query.
 * The OS preference is resolved to a concrete value HERE, by a script, which is what keeps
 * the dashboard dark whatever the OS says — its root layout never runs this script, so its
 * `<html>` never carries `data-theme="light"`.
 *
 * WHY A SCRIPT AND NOT THE SERVER. The server cannot know the choice without reading a
 * cookie or a header in the root layout, and under Cache Components that turns all 163
 * prerendered pages dynamic. The script runs synchronously while `<head>` is parsed, before
 * any stylesheet paints, so the first frame is already the right theme and the pages stay
 * static. `suppressHydrationWarning` on `<html>` covers the one attribute it writes.
 *
 * `THEME_SCRIPT` and `resolveTheme` are the SAME rule written twice — once as a string the
 * browser runs before React exists, once as a function `ThemeSwitch` calls — and
 * `__tests__/theme-script.test.ts` runs the string against the function's cases so the two
 * cannot drift. The string is ES5 on purpose: it runs unbundled, untranspiled, in whatever
 * browser arrived.
 */

/** The `localStorage` key. Present only once the visitor has CHOSEN; absent means "follow the OS". */
export const THEME_STORAGE_KEY = 'theme';

export const THEMES = ['light', 'dark'] as const;
export type Theme = (typeof THEMES)[number];

/** The media query the OS preference is read from, shared by the script and the switch. */
export const PREFERS_LIGHT_QUERY = '(prefers-color-scheme: light)';

export function isTheme(value: unknown): value is Theme {
  return value === 'light' || value === 'dark';
}

/**
 * A stored choice wins; otherwise the OS decides, and anything the OS does not say is dark,
 * the site's original and default theme.
 */
export function resolveTheme(stored: string | null, prefersLight: boolean): Theme {
  if (isTheme(stored)) return stored;
  return prefersLight ? 'light' : 'dark';
}

/**
 * Read the stored choice. `localStorage` THROWS rather than returning null in some private
 * windows and when storage is blocked, and a throw here must mean "no choice", not a crash.
 */
export function readStoredTheme(): Theme | null {
  try {
    const stored = window.localStorage.getItem(THEME_STORAGE_KEY);
    return isTheme(stored) ? stored : null;
  } catch {
    return null;
  }
}

/** Persist a choice. A storage failure costs only persistence; the attribute is already set. */
export function storeTheme(theme: Theme): void {
  try {
    window.localStorage.setItem(THEME_STORAGE_KEY, theme);
  } catch {
    // Private window or blocked storage: the theme applies for this page view only.
  }
}

export function prefersLight(): boolean {
  return typeof window.matchMedia === 'function' && window.matchMedia(PREFERS_LIGHT_QUERY).matches;
}

export function applyTheme(theme: Theme): void {
  document.documentElement.dataset.theme = theme;
}

/** The inline `<head>` script. Rendered by `app/[locale]/layout.tsx` and nowhere else. */
export const THEME_SCRIPT = `(function(){var d=document.documentElement,t=null;try{t=localStorage.getItem(${JSON.stringify(
  THEME_STORAGE_KEY,
)})}catch(e){}if(t!=="light"&&t!=="dark"){t=window.matchMedia&&window.matchMedia(${JSON.stringify(
  PREFERS_LIGHT_QUERY,
)}).matches?"light":"dark"}d.dataset.theme=t})()`;
