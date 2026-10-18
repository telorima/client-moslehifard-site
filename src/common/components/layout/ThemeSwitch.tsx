// src/common/components/layout/ThemeSwitch.tsx
'use client';
/**
 * LIGHT / DARK — the masthead's second control, beside the language switch.
 *
 * ONE BUTTON SINCE PROMPT 20, not a `ds/TabSwitch` of two segments. It switches to the
 * OTHER theme and shows that theme's icon — a sun on the dark theme (press to go light), a
 * moon on the light theme (press to go dark) — the same "names the thing it switches to"
 * shape `LanguageSwitch` now has. The tab-shaped track this replaced is `theme-switch.test`
 * history now; `ds/TabSwitch` itself is untouched and still serves the dashboard's language
 * switch and the two switches this component used to be built from.
 *
 * ═══ WHO DECIDES THE THEME ═════════════════════════════════════════════════════════
 * Not this component. `THEME_SCRIPT` (`common/lib/theme/`) runs in `<head>` before first
 * paint and writes `data-theme` on `<html>`: the stored choice if there is one, else the
 * OS preference. This component only READS that attribute, and writes it when pressed. It
 * reads through `useSyncExternalStore` with a `null` server snapshot, because the server
 * cannot know the theme: the pages are prerendered, and reading a cookie in the layout to
 * find out would make every one of them dynamic. So the server HTML cannot know which icon
 * names the right action either — see below for how it is still never wrong on the first
 * frame.
 *
 * A press writes the attribute and `localStorage`, and that is all: CSS does the rest.
 * Until the visitor has pressed once, the OS preference is live — changing it flips the
 * page. After a press, the stored choice wins and the OS is ignored.
 *
 * ═══ BOTH ICONS RENDER ALWAYS; CSS SHOWS ONE ═══════════════════════════════════════
 * Waiting for hydration to know the theme and then picking an icon would mean the server
 * (which does not know the theme) renders neither icon or the wrong one, for one frame.
 * Instead both `Sun` and `Moon` are always in the markup, and a `route.css` rule keyed on
 * `html[data-theme]` — the exact pattern the masthead logo already uses — shows the right
 * one. `THEME_SCRIPT` has written the attribute before this paints, so the first frame is
 * already correct, with no JavaScript swap and no flash.
 *
 * The accessible name is different: it NEEDS the resolved theme, which only the store
 * (after hydration) has. Before that it is the generic `ui.theme`; a mislabelled action for
 * one frame is a smaller cost than a `null` name.
 *
 * ═══ WHY THE BOX IS A `<span>`, NOT UTILITIES ON THE `<button>` ════════════════════
 * `variants/masthead-switch.ts` has the full argument: `base.css` resets `button`
 * UNLAYERED, which beats Tailwind utilities on the element itself, so the border, the size
 * and the colour live on a wrapping span and the button only lays out.
 */
import { useEffect, useLayoutEffect, useSyncExternalStore } from 'react';
import { MoonIcon, SunIcon } from '@/common/icons/outline';
import {
  mastheadSwitchControlVariants,
  mastheadSwitchVariants,
  type MastheadSwitchSurface,
} from '@/common/components/variants/masthead-switch';
import {
  PREFERS_LIGHT_QUERY,
  THEME_STORAGE_KEY,
  applyTheme,
  isTheme,
  prefersLight,
  readStoredTheme,
  resolveTheme,
  storeTheme,
  type Theme,
} from '@/common/lib/theme';
import { cn } from '@/common/lib/utils';

export interface ThemeSwitchProps {
  /** `t('ui.theme')` — the accessible name before hydration, when the theme is unknown. */
  label: string;
  /** `t('ui.themeToLight')` and `t('ui.themeToDark')` — named by the theme pressing goes TO. */
  labels: { toLight: string; toDark: string };
  /** Where the caller places it — the masthead pushes it to the end of its row. */
  className?: string;
  /**
   * `chip` (the default) is the masthead's raised square; `plain` (prompt 37) is the viewer
   * rail's copy, bare like the rail's icons. See `variants/masthead-switch.ts`.
   */
  surface?: MastheadSwitchSurface;
}

function subscribe(onChange: () => void): () => void {
  const observer = new MutationObserver(onChange);
  observer.observe(document.documentElement, {
    attributes: true,
    attributeFilter: ['data-theme'],
  });
  return () => observer.disconnect();
}

function getSnapshot(): Theme | null {
  const theme = document.documentElement.dataset.theme;
  return isTheme(theme) ? theme : null;
}

function getServerSnapshot(): Theme | null {
  return null;
}

export function ThemeSwitch({ label, labels, className, surface }: ThemeSwitchProps) {
  const current = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);

  // In development, Strict Mode's remount resets `<html>` to the attributes React manages,
  // clearing the one the head script set. Re-apply it before paint. In production the
  // attribute is always there and this does nothing.
  useLayoutEffect(() => {
    if (getSnapshot() === null) applyTheme(resolveTheme(readStoredTheme(), prefersLight()));
  }, []);

  useEffect(() => {
    // The OS preference, followed only while the visitor has never chosen.
    const media =
      typeof window.matchMedia === 'function' ? window.matchMedia(PREFERS_LIGHT_QUERY) : null;
    const onMedia = (event: MediaQueryListEvent) => {
      if (readStoredTheme() === null) applyTheme(event.matches ? 'light' : 'dark');
    };
    // A choice made in another tab of the site applies here too.
    const onStorage = (event: StorageEvent) => {
      if (event.key === THEME_STORAGE_KEY && isTheme(event.newValue)) applyTheme(event.newValue);
    };
    media?.addEventListener('change', onMedia);
    window.addEventListener('storage', onStorage);
    return () => {
      media?.removeEventListener('change', onMedia);
      window.removeEventListener('storage', onStorage);
    };
  }, []);

  function toggle() {
    const from = getSnapshot() ?? 'dark';
    const to: Theme = from === 'light' ? 'dark' : 'light';
    applyTheme(to);
    storeTheme(to);
  }

  const name = current == null ? label : current === 'light' ? labels.toDark : labels.toLight;

  return (
    <span className={cn(mastheadSwitchVariants({ surface }), 'theme-switch', className)}>
      <button
        type="button"
        className={mastheadSwitchControlVariants()}
        onClick={toggle}
        aria-label={name}
      >
        {/* Both render always; `route.css` shows one per `html[data-theme]`, the same
            pattern the masthead logo uses, so the server markup is never wrong. */}
        <SunIcon className="theme-switch__icon theme-switch__icon--to-light" />
        <MoonIcon className="theme-switch__icon theme-switch__icon--to-dark" />
      </button>
    </span>
  );
}
