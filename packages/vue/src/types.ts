import type { ComputedRef, Ref } from 'vue'
import type { ElementLike } from '@themeply/core/runtime'

/** Minimal `localStorage`-compatible persistence interface. */
export interface StorageLike {
  getItem(key: string): string | null
  setItem(key: string, value: string): void
}

/** Resolved OS color-scheme preference. */
export type SystemPreference = 'dark' | 'light'

/**
 * App-wide module augmentation registry for closed typed theme names:
 * ```ts
 * declare module '@themeply/vue' {
 *   interface ThemeplyRegister { theme: 'light' | 'dark' | 'sepia' }
 * }
 * ```
 */
export interface ThemeplyRegister {}

export type ThemeNameOf<TRegister> = TRegister extends { theme: infer TName extends string } ? TName : string
export type ThemeName = ThemeNameOf<ThemeplyRegister>
export type ThemePreference = ThemeName | 'system'

/** Structural target element for `@themeply/vue` DOM writes and CSP-safe transition locking. */
export interface VueTargetElement extends ElementLike {
  setAttribute(name: string, value: string): void
  removeAttribute?(name: string): void
  ownerDocument?: Document | null
}

/** Structural `MediaQueryList` seam supporting change subscription and teardown. */
export interface MediaQueryLike {
  readonly matches: boolean
  addEventListener?: (type: 'change', cb: () => void) => void
  removeEventListener?: (type: 'change', cb: () => void) => void
}

export interface UseThemeOptions {
  /** Known theme names; `toggle()` cycles the first two by default. Default `['light', 'dark']`. */
  themes?: readonly ThemeName[] | undefined
  /** Optional polarity map (`theme -> 'light' | 'dark'`) driving `isDark` for custom themes. */
  schemes?: Readonly<Record<string, 'light' | 'dark'>> | undefined
  /** Fallback preference when nothing is persisted (`'system'` or theme name). Default `'system'`. */
  default?: ThemePreference | '' | undefined
  /** `localStorage` key, or `null` to disable persistence. Default `'themeply-theme'`. */
  storageKey?: string | null | undefined
  /** DOM attribute driven by theme switches. Default `'data-theme'`. */
  attribute?: string | undefined
  /** Theme names used for system `'dark'` / `'light'` resolution. */
  system?: { dark: ThemeName; light: ThemeName } | undefined
  /** Suppress CSS transitions during theme switch via CSP-safe `[data-themeply-switching]`. Default `true`. */
  disableTransition?: boolean | undefined
  /** Transition strategy (`'css'` default when transitions enabled, `'none'` immediate, `'view-transition'` uses `document.startViewTransition`). */
  transition?: 'none' | 'css' | 'view-transition' | undefined
  /** Runtime CSS variable patches keyed by theme name. */
  runtimeVars?: Readonly<Record<string, Readonly<Record<string, string>>>> | undefined
  /** Seam: DOM target element. Default `() => document.documentElement`. */
  target?: (() => VueTargetElement | null) | undefined
  /** Seam: persistence backend. Default `() => localStorage`. */
  storage?: (() => StorageLike | null) | undefined
  /** Seam: media query matcher. Default `(q) => window.matchMedia(q)`. */
  media?: ((query: string) => MediaQueryLike) | undefined
}

export interface UseThemeReturn {
  /** Active user preference (`'system'` or explicit theme name). */
  readonly preference: Readonly<Ref<ThemePreference>>
  /** Resolved concrete theme name applied to the DOM (`'system'` resolved via `system`). */
  readonly theme: Readonly<Ref<ThemeName>>
  /** Alias of `theme` exposing the resolved concrete theme name. */
  readonly resolvedTheme: Readonly<Ref<ThemeName>>
  /** Live OS preference (`prefers-color-scheme`). */
  readonly system: Readonly<Ref<SystemPreference>>
  /** Whether the active resolved theme is dark (via `schemes` map or `system.dark`). */
  readonly isDark: ComputedRef<boolean>
  /** Sets and persists a preference (rejects unknown themes when `themes` allowlist is closed). */
  set(preference: ThemePreference): void
  /** Cycles between two themes (defaults to the first two entries of `themes`). */
  toggle(a?: ThemeName, b?: ThemeName): void
  /** Applies an owned runtime variable patch (e.g., live multi-tenant overrides). */
  applyPatch(vars: Readonly<Record<string, string>>): void
  /** Clears only the owned runtime variable patch applied via `applyPatch()`. */
  clearPatch(): void
  /** Client-only initialization: reads storage/media, applies initial theme, subscribes to changes. */
  init(): void
  /** Detaches media/storage listeners, clears transition locks, and releases owned style appliers. */
  dispose(): void
}
