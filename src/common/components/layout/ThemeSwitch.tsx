// src/common/components/layout/ThemeSwitch.tsx
'use client';
/**
 * LIGHT / DARK — the masthead's second switch (prompt 17), beside the language switch.
 *
 * The same `ds/TabSwitch` as `LanguageSwitch`, with one difference that follows from what
 * it does: its segments SET the theme rather than navigate, so they are real `<button>`s
 * announced with `aria-pressed` (`announce="pressed"`), not links with `aria-current`.
 *
 * ═══ WHO DECIDES THE THEME ═════════════════════════════════════════════════════════
 * Not this component. `THEME_SCRIPT` (`common/lib/theme/`) runs in `<head>` before first
 * paint and writes `data-theme` on `<html>`: the stored choice if there is one, else the
 * OS preference. This component only READS that attribute, and writes it when pressed.
 * It reads through `useSyncExternalStore` with a `null` server snapshot, because the server
 * cannot know the theme: the pages are prerendered, and reading a cookie in the layout to
 * find out would make all 163 of them dynamic. So the server HTML has neither segment
 * filled, and the right one fills as soon as the switch hydrates. The PAGE is the right
 * theme from the first frame either way; only the switch's fill waits for hydration.
 *
 * A press writes the attribute and `localStorage`, and that is all: CSS does the rest.
 * Until the visitor has pressed once, the OS preference is live — changing it flips the
 * page. After a press, the stored choice wins and the OS is ignored.
 *
 * ═══ WHY THE PADDING IS IN `route.css` ═════════════════════════════════════════════
 * `base.css` resets `button` UNLAYERED (`padding: 0; font: inherit`), and an unlayered
 * declaration beats every Tailwind utility — the wall AGENTS.md 16.1 and 16.6 both hit.
 * The colour is safe, because `TabSwitch` paints the wrapping `<span>` and the button
 * inherits it. The padding the variant gives the control is not, so `.theme-switch button`
 * restates it in `route.css`.
 */
import { useEffect, useLayoutEffect, useSyncExternalStore } from 'react';
import { TabSwitch, TabSwitchItem } from '@/common/components/ds';
import {
  PREFERS_LIGHT_QUERY,
  THEME_STORAGE_KEY,
  THEMES,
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
  /** `t('ui.theme')` — the group's accessible name, passed in from the server. */
  label: string;
  /** `t('ui.themeLight')` and `t('ui.themeDark')`, the two segments' text. */
  labels: Record<Theme, string>;
  /** Where the caller places it — the masthead pushes it to the end of its row. */
  className?: string;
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

export function ThemeSwitch({ label, labels, className }: ThemeSwitchProps) {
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

  function choose(theme: Theme) {
    applyTheme(theme);
    storeTheme(theme);
  }

  return (
    <TabSwitch aria-label={label} className={cn('theme-switch', className)}>
      {THEMES.map(theme => (
        <TabSwitchItem
          key={theme}
          announce="pressed"
          active={theme === current}
          onClick={() => choose(theme)}
        >
          {labels[theme]}
        </TabSwitchItem>
      ))}
    </TabSwitch>
  );
}
