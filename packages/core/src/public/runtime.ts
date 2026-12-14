/**
 * `@themeply/core/runtime` — inline CSS-variable applier.
 *
 * Same implementations as the root entry. Does not resolve a theme.
 */
export { applyTheme, clearTheme, createStyleApplier, themeVars } from '../runtime'
export type { ElementLike, StyleApplier } from '../runtime'
export { ThemeplyError, THEMEPLY_ERROR_CODES } from '../errors'
export type { ThemeplyErrorCode, ThemeplyErrorOptions } from '../errors'
export type { CssVarName, ResolvedTheme } from '../types'
