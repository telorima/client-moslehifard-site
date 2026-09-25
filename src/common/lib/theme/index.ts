// src/common/lib/theme/index.ts
/**
 * The light/dark theme of the public site: the storage key, the resolution rule, and the
 * inline script that applies it before first paint. See `theme-script.ts`.
 */
export {
  PREFERS_LIGHT_QUERY,
  THEME_SCRIPT,
  THEME_STORAGE_KEY,
  THEMES,
  applyTheme,
  isTheme,
  prefersLight,
  readStoredTheme,
  resolveTheme,
  storeTheme,
  type Theme,
} from './theme-script';
