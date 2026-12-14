import type { ThemeInitScriptOptions } from '@themeply/core/anti-fouc'
import type { ResolvedTheme } from '@themeply/core/compiler'
import type { ModuleOptions, ModulePublicRuntimeConfig } from '../types'

/** Foundation CSS imports injected in order (`tokens.css` before `index.css`). */
export const FOUNDATION_CSS = ['@themeply/css/tokens.css', '@themeply/css/index.css'] as const

export const MODULE_DEFAULTS = {
  css: true,
  storageKey: 'themeply-theme',
  themes: ['light', 'dark'] as readonly string[],
  schemes: {} as Readonly<Record<string, 'light' | 'dark'>>,
  attribute: 'data-theme',
  fouc: true,
} as const

export interface DerivedThemeMeta {
  readonly themes?: readonly string[] | undefined
  readonly schemes?: Readonly<Record<string, 'light' | 'dark'>> | undefined
  readonly darkTheme?: string | undefined
  readonly lightTheme?: string | undefined
}

export function deriveThemeMeta(resolved: ResolvedTheme): DerivedThemeMeta {
  const themeNames = Object.keys(resolved.themes).sort()
  const baseScheme = resolved.schemes.base
  const baseDefaultName = baseScheme === 'dark' ? 'dark' : 'light'
  const names = new Set<string>([baseDefaultName, ...themeNames])
  const darkTheme =
    themeNames.find((name) => resolved.schemes[name] === 'dark') ??
    (baseScheme === 'dark' ? 'dark' : undefined)
  const lightTheme =
    themeNames.find((name) => resolved.schemes[name] === 'light') ??
    (baseScheme !== 'dark' ? 'light' : undefined)
  return {
    themes: [...names],
    schemes: { ...resolved.schemes },
    ...(darkTheme !== undefined ? { darkTheme } : {}),
    ...(lightTheme !== undefined ? { lightTheme } : {}),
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
): ModulePublicRuntimeConfig['themeply'] {
  const darkTheme = derived?.darkTheme && derived.darkTheme !== 'dark' ? derived.darkTheme : undefined
  const lightTheme = derived?.lightTheme && derived.lightTheme !== 'light' ? derived.lightTheme : undefined
  return {
    storageKey: options.storageKey ?? MODULE_DEFAULTS.storageKey,
    default: options.default ?? '',
    themes: [...(options.themes ?? derived?.themes ?? MODULE_DEFAULTS.themes)],
    schemes: { ...derived?.schemes, ...options.schemes },
    attribute: effectiveThemeAttribute(options),
    ...(darkTheme !== undefined ? { darkTheme } : {}),
    ...(lightTheme !== undefined ? { lightTheme } : {}),
  }
}

export function buildFoucScriptOptions(
  options: ModuleOptions,
  derived?: DerivedThemeMeta,
): ThemeInitScriptOptions {
  const darkTheme = derived?.darkTheme && derived.darkTheme !== 'dark' ? derived.darkTheme : undefined
  const lightTheme = derived?.lightTheme && derived.lightTheme !== 'light' ? derived.lightTheme : undefined
  return {
    storageKey: options.storageKey ?? MODULE_DEFAULTS.storageKey,
    attribute: effectiveThemeAttribute(options),
    default: options.default,
    themes: [...(options.themes ?? derived?.themes ?? MODULE_DEFAULTS.themes)],
    ...(darkTheme !== undefined ? { darkTheme } : {}),
    ...(lightTheme !== undefined ? { lightTheme } : {}),
  }
}
