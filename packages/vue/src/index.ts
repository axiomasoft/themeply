/**
 * `@themeply/vue` — SSR-isolated reactive theme state & Vue plugin backed by `@themeply/core`.
 */
export { SYSTEM_PREFERENCE } from './defaults'
export { ThemeplyVueError } from './errors'
export type { ThemeplyVueErrorCode } from './errors'
export * from './global-extensions'
export { THEME_INJECTION_KEY, themeplyPlugin } from './plugin'
export { createThemeState } from './state'
export { useTheme } from './use-theme'
export {
  createCookieStorage,
  parseClientHintColorScheme,
  parseThemeFromCookieHeader,
} from './cookie-storage'
export type { CookieStorageOptions } from './cookie-storage'
export type {
  MediaQueryLike,
  StorageLike,
  SystemPreference,
  ThemeName,
  ThemeNameOf,
  ThemePreference,
  ThemeplyRegister,
  UseThemeOptions,
  UseThemeReturn,
  VueTargetElement,
} from './types'
