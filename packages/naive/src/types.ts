import type { GlobalThemeOverrides } from 'naive-ui'

export interface ToNaiveOptions {
  /** Theme key in `resolved.themes` to overlay onto the base; omitted selects base (`:root`). */
  theme?: string | undefined
  /**
   * Light/dark branch selector for appearance-aware ink and state derivation.
   * Defaults to `resolved.schemes[opts.theme ?? 'base']`, falling back to `'light'`.
   */
  appearance?: 'light' | 'dark' | undefined
  /**
   * Behavior when a colour resolves to a non-literal value (`var()`, `color-mix()`, etc.).
   * `'throw'` (default) throws `ThemeonError('BAD_COLOR')`; `'skip'` omits unparseable roles.
   */
  onInvalidColor?: 'throw' | 'skip' | undefined
  /** Extra per-component / peers overrides, deep-merged over generated overrides. */
  overrides?: GlobalThemeOverrides | undefined
}

/** @deprecated Use {@link ToNaiveOptions}. */
export type ToNativeOptions = ToNaiveOptions

/** Map of breakpoint name -> overrides patch applied when that breakpoint is active. */
export type BreakpointOverrides = Readonly<Record<string, GlobalThemeOverrides>>
