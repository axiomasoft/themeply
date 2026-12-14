/**
 * Re-export shim for `@themeply/vue/anti-fouc` backed by `@themeply/core/anti-fouc`.
 * Kept pure (zero imports from `vue`).
 */
export { themeInitScript } from '@themeply/core/anti-fouc'
export type { ThemeInitScriptOptions } from '@themeply/core/anti-fouc'
