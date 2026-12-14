/**
 * `@themeply/core/anti-fouc` — pure zero-dependency anti-FOUC inline script generator
 * and shared preference resolution helpers. Safe for browser, edge, Node, and SSR bundles.
 */
export {
  DEFAULT_ATTRIBUTE,
  DEFAULT_DARK_THEME,
  DEFAULT_LIGHT_THEME,
  DEFAULT_STORAGE_KEY,
  SYSTEM_PREFERENCE,
  asThemeName,
  resolveThemePreference,
  themeInitScript,
} from '../anti-fouc/index'
export type {
  ResolveThemePreferenceInput,
  ResolvedThemePreference,
  ThemeInitScriptOptions,
} from '../anti-fouc/index'
export { ThemeplyError, THEMEPLY_ERROR_CODES } from '../errors'
export type { ThemeplyErrorCode, ThemeplyErrorOptions } from '../errors'
