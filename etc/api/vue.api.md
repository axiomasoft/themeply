# @themeply/vue

> Packed `.d.ts` snapshot for public export map entries. Update with `pnpm api-report:update`.

## Export `.`

<!-- types: ./dist/index.d.ts -->

### File `dist/index.d.ts`

```dts
import { SYSTEM_PREFERENCE } from "@themeply/core/anti-fouc";
import { ComputedRef, InjectionKey, Plugin, Ref } from "vue";
import { ElementLike } from "@themeply/core/runtime";

//#region src/errors.d.ts
/** Error codes thrown by `@themeply/vue`. */
type ThemeplyVueErrorCode = 'NO_PROVIDER' | 'UNKNOWN_THEME';
/** Typed runtime error for `@themeply/vue`. */
declare class ThemeplyVueError extends Error {
  readonly code: ThemeplyVueErrorCode;
  constructor(code: ThemeplyVueErrorCode, message: string, options?: ErrorOptions);
}
//#endregion
//#region src/types.d.ts
/** Minimal `localStorage`-compatible persistence interface. */
interface StorageLike {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
}
/** Resolved OS color-scheme preference. */
type SystemPreference = 'dark' | 'light';
/**
 * App-wide module augmentation registry for closed typed theme names:
 * ```ts
 * declare module '@themeply/vue' {
 *   interface ThemeplyRegister { theme: 'light' | 'dark' | 'sepia' }
 * }
 * ```
 */
interface ThemeplyRegister {}
type ThemeNameOf<TRegister> = TRegister extends {
  theme: infer TName extends string;
} ? TName : string;
type ThemeName = ThemeNameOf<ThemeplyRegister>;
type ThemePreference = ThemeName | 'system';
/** Structural target element for `@themeply/vue` DOM writes and CSP-safe transition locking. */
interface VueTargetElement extends ElementLike {
  setAttribute(name: string, value: string): void;
  removeAttribute?(name: string): void;
  ownerDocument?: Document | null;
}
/** Structural `MediaQueryList` seam supporting change subscription and teardown. */
interface MediaQueryLike {
  readonly matches: boolean;
  addEventListener?: (type: 'change', cb: () => void) => void;
  removeEventListener?: (type: 'change', cb: () => void) => void;
}
interface UseThemeOptions {
  /** Known theme names; `toggle()` cycles the first two by default. Default `['light', 'dark']`. */
  themes?: readonly ThemeName[] | undefined;
  /** Optional polarity map (`theme -> 'light' | 'dark'`) driving `isDark` for custom themes. */
  schemes?: Readonly<Record<string, 'light' | 'dark'>> | undefined;
  /** Fallback preference when nothing is persisted (`'system'` or theme name). Default `'system'`. */
  default?: ThemePreference | '' | undefined;
  /** `localStorage` key, or `null` to disable persistence. Default `'themeply-theme'`. */
  storageKey?: string | null | undefined;
  /** DOM attribute driven by theme switches. Default `'data-theme'`. */
  attribute?: string | undefined;
  /** Theme names used for system `'dark'` / `'light'` resolution. */
  system?: {
    dark: ThemeName;
    light: ThemeName;
  } | undefined;
  /** Suppress CSS transitions during theme switch via CSP-safe `[data-themeply-switching]`. Default `true`. */
  disableTransition?: boolean | undefined;
  /** Transition strategy (`'css'` default when transitions enabled, `'none'` immediate, `'view-transition'` uses `document.startViewTransition`). */
  transition?: 'none' | 'css' | 'view-transition' | undefined;
  /** Runtime CSS variable patches keyed by theme name. */
  runtimeVars?: Readonly<Record<string, Readonly<Record<string, string>>>> | undefined;
  /** Seam: DOM target element. Default `() => document.documentElement`. */
  target?: (() => VueTargetElement | null) | undefined;
  /** Seam: persistence backend. Default `() => localStorage`. */
  storage?: (() => StorageLike | null) | undefined;
  /** Seam: media query matcher. Default `(q) => window.matchMedia(q)`. */
  media?: ((query: string) => MediaQueryLike) | undefined;
}
interface UseThemeReturn {
  /** Active user preference (`'system'` or explicit theme name). */
  readonly preference: Readonly<Ref<ThemePreference>>;
  /** Resolved concrete theme name applied to the DOM (`'system'` resolved via `system`). */
  readonly theme: Readonly<Ref<ThemeName>>;
  /** Alias of `theme` exposing the resolved concrete theme name. */
  readonly resolvedTheme: Readonly<Ref<ThemeName>>;
  /** Live OS preference (`prefers-color-scheme`). */
  readonly system: Readonly<Ref<SystemPreference>>;
  /** Whether the active resolved theme is dark (via `schemes` map or `system.dark`). */
  readonly isDark: ComputedRef<boolean>;
  /** Sets and persists a preference (rejects unknown themes when `themes` allowlist is closed). */
  set(preference: ThemePreference): void;
  /** Cycles between two themes (defaults to the first two entries of `themes`). */
  toggle(a?: ThemeName, b?: ThemeName): void;
  /** Applies an owned runtime variable patch (e.g., live multi-tenant overrides). */
  applyPatch(vars: Readonly<Record<string, string>>): void;
  /** Clears only the owned runtime variable patch applied via `applyPatch()`. */
  clearPatch(): void;
  /** Client-only initialization: reads storage/media, applies initial theme, subscribes to changes. */
  init(): void;
  /** Detaches media/storage listeners, clears transition locks, and releases owned style appliers. */
  dispose(): void;
}
//#endregion
//#region src/global-extensions.d.ts
declare module 'vue' {
  interface ComponentCustomProperties {
    /** Per-app theme state provided by `themeplyPlugin` (`app.use(themeplyPlugin)`). */
    $theme: UseThemeReturn;
  }
}
//#endregion
//#region src/plugin.d.ts
/** Injection key for the per-app theme state instance provided by `themeplyPlugin`. */
declare const THEME_INJECTION_KEY: InjectionKey<UseThemeReturn>;
declare const themeplyPlugin: Plugin<UseThemeOptions | undefined>;
//#endregion
//#region src/state.d.ts
/** Creates an isolated per-app/per-request reactive theme state instance (SSR-safe). */
declare function createThemeState(options?: UseThemeOptions): UseThemeReturn;
//#endregion
//#region src/use-theme.d.ts
/**
 * Returns the per-app theme state injected by `themeplyPlugin`.
 * Throws `ThemeplyVueError('NO_PROVIDER')` if called outside an app with `themeplyPlugin` installed
 * (ensuring strict SSR request isolation with zero module-global mutable state).
 */
declare function useTheme(_options?: UseThemeOptions): UseThemeReturn;
//#endregion
//#region src/cookie-storage.d.ts
interface CookieStorageOptions {
  /** Cookie max-age in seconds (default 31536000 = 1 year). */
  readonly maxAge?: number | undefined;
  /** Cookie path (default `'/'`). */
  readonly path?: string | undefined;
  /** SameSite policy (default `'Lax'`). */
  readonly sameSite?: 'Strict' | 'Lax' | 'None' | undefined;
  /** Set `Secure` attribute. */
  readonly secure?: boolean | undefined;
  /** Optional cookie domain. */
  readonly domain?: string | undefined;
}
/**
 * Parses a named cookie from an HTTP `Cookie` header string (SSR-safe).
 */
declare function parseThemeFromCookieHeader(cookieHeader: string | null | undefined, key: string): string | null;
/**
 * Parses HTTP `Sec-CH-Prefers-Color-Scheme` header accepting both quoted (`"dark"`)
 * and unquoted (`dark` / `light`) wire forms per Chromium/WICG spec.
 */
declare function parseClientHintColorScheme(headerValue: string | null | undefined): 'dark' | 'light' | undefined;
/**
 * Creates a `StorageLike` driver backed by `document.cookie` so SSR requests receive the active
 * theme preference without hydration mismatches.
 */
declare function createCookieStorage(opts?: CookieStorageOptions): StorageLike;
//#endregion
export { type CookieStorageOptions, type MediaQueryLike, SYSTEM_PREFERENCE, type StorageLike, type SystemPreference, THEME_INJECTION_KEY, type ThemeName, type ThemeNameOf, type ThemePreference, type ThemeplyRegister, ThemeplyVueError, type ThemeplyVueErrorCode, type UseThemeOptions, type UseThemeReturn, type VueTargetElement, createCookieStorage, createThemeState, parseClientHintColorScheme, parseThemeFromCookieHeader, themeplyPlugin, useTheme };
```

## Export `./anti-fouc`

<!-- types: ./dist/anti-fouc.d.ts -->

### File `dist/anti-fouc.d.ts`

```dts
import { ThemeInitScriptOptions, themeInitScript } from "@themeply/core/anti-fouc";
export { type ThemeInitScriptOptions, themeInitScript };
```
