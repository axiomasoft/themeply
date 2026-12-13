/**
 * Re-export shim for `@themeon/vue/anti-fouc` backed by `@themeon/core/anti-fouc`.
 * Kept pure (zero imports from `vue`).
 */
export { themeInitScript } from '@themeon/core/anti-fouc'
export type { ThemeInitScriptOptions } from '@themeon/core/anti-fouc'
