import type { ThemeInitScriptOptions } from '@themeon/core/anti-fouc'
import type { ResolvedTheme } from '@themeon/core/compiler'
import type { ModuleOptions, ModulePublicRuntimeConfig } from '../types'

/** Foundation CSS imports injected in order (`tokens.css` before `index.css`). */
export const FOUNDATION_CSS = ['@themeon/css/tokens.css', '@themeon/css/index.css'] as const

export const MODULE_DEFAULTS = {
  css: true,
  storageKey: 'themeon-theme',
  themes: ['light', 'dark'] as readonly string[],
  schemes: {} as Readonly<Record<string, 'light' | 'dark'>>,
  attribute: 'data-theme',
  fouc: true,
} as const

export interface DerivedThemeMeta {
  readonly themes?: readonly string[] | undefined
  readonly schemes?: Readonly<Record<string, 'light' | 'dark'>> | undefined
}

export function deriveThemeMeta(resolved: ResolvedTheme): DerivedThemeMeta {
  const names = new Set<string>(['light', ...Object.keys(resolved.themes)])
  return {
    themes: [...names],
    schemes: { ...resolved.schemes },
  }
}

export function effectiveThemeAttribute(options: ModuleOptions): string {
  return options.attribute ?? options.serialize?.themeAttribute ?? MODULE_DEFAULTS.attribute
}

export function shouldPushCss(options: ModuleOptions): boolean {
  return options.css !== false
}

export function toPublicRuntimeConfig(
  options: ModuleOptions,
  derived?: DerivedThemeMeta,
): ModulePublicRuntimeConfig['themeon'] {
  return {
    storageKey: options.storageKey ?? MODULE_DEFAULTS.storageKey,
    default: options.default ?? '',
    themes: [...(options.themes ?? derived?.themes ?? MODULE_DEFAULTS.themes)],
    schemes: { ...derived?.schemes, ...options.schemes },
    attribute: effectiveThemeAttribute(options),
  }
}

export function buildFoucScriptOptions(
  options: ModuleOptions,
  derived?: DerivedThemeMeta,
): ThemeInitScriptOptions {
  return {
    storageKey: options.storageKey ?? MODULE_DEFAULTS.storageKey,
    attribute: effectiveThemeAttribute(options),
    default: options.default,
    themes: [...(options.themes ?? derived?.themes ?? MODULE_DEFAULTS.themes)],
  }
}
