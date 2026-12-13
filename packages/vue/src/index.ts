/**
 * `@themeon/vue` — SSR-isolated reactive theme state & Vue plugin backed by `@themeon/core`.
 */
export { SYSTEM_PREFERENCE } from './defaults'
export { ThemeonVueError } from './errors'
export type { ThemeonVueErrorCode } from './errors'
export * from './global-extensions'
export { THEME_INJECTION_KEY, themeonPlugin } from './plugin'
export { createThemeState } from './state'
export { useTheme } from './use-theme'
export type {
  MediaQueryLike,
  StorageLike,
  SystemPreference,
  ThemeName,
  ThemeNameOf,
  ThemePreference,
  ThemeonRegister,
  UseThemeOptions,
  UseThemeReturn,
  VueTargetElement,
} from './types'
