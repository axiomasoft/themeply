import type { GlobalThemeOverrides } from 'naive-ui'

export interface ToNaiveOptions {
  /** Theme key in `resolved.themes` to overlay onto the base; omitted selects base (`:root`). */
  theme?: string | undefined
  /**
   * Optional live variable overrides (e.g. from `composeTenantTheme` or `applyThemePatch`)
   * layered on top of the selected theme.
   */
  vars?: Readonly<Record<string, string>> | undefined
  /**
   * Light/dark branch selector for appearance-aware ink and state derivation.
   * Defaults to `resolved.schemes[opts.theme ?? 'base']`, falling back to `'light'`.
   */
  appearance?: 'light' | 'dark' | undefined
  /**
   * Behavior when a colour resolves to a non-literal value (`var()`, `color-mix()`, etc.).
   * `'throw'` (default) throws `ThemeplyError('BAD_COLOR')`; `'skip'` omits unparseable roles.
   */
  onInvalidColor?: 'throw' | 'skip' | undefined
  /** Extra per-component / peers overrides, deep-merged over generated overrides. */
  overrides?: GlobalThemeOverrides | undefined
}

/** Map of breakpoint name -> overrides patch applied when that breakpoint is active. */
export type BreakpointOverrides = Readonly<Record<string, GlobalThemeOverrides>>
