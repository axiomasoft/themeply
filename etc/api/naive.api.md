# @themeply/naive

> Packed `.d.ts` snapshot for public export map entries. Update with `pnpm api-report:update`.

## Export `.`

<!-- types: ./dist/index.d.ts -->

### File `dist/index.d.ts`

```dts
import { ResolvedTheme } from "@themeply/core";
import { ComputedRef, MaybeRefOrGetter } from "vue";
import { GlobalThemeOverrides } from "naive-ui";

//#region src/color.d.ts
/**
 * Parses any CSS Color 4 color string and returns full hex (`#rrggbb` or `#rrggbbaa` when `alpha < 1`).
 * Unparseable inputs pass through unchanged.
 */
declare function toHex(value: string): string;
interface DeriveInput {
  /** Base solid fill (hex). */
  base: string;
  /** Light/dark appearance scale direction. */
  appearance: 'light' | 'dark';
  /** Explicit hover override if defined in the theme. */
  hover?: string | undefined;
  /** Explicit pressed override if defined in the theme. */
  pressed?: string | undefined;
  /** Explicit suppl override if defined in the theme. */
  suppl?: string | undefined;
}
/**
 * Derives missing `*Hover`, `*Pressed`, and `*Suppl` colors consistent with Themeply's OKLCH scale.
 */
declare function deriveInteractionStates(i: DeriveInput): {
  hover: string;
  pressed: string;
  suppl: string;
};
//#endregion
//#region src/merge.d.ts
/**
 * Recursively deep-clones and merges Naive UI `GlobalThemeOverrides` layers without
 * mutating inputs, sharing nested object references, or permitting prototype pollution.
 */
declare function mergeOverrides(...layers: (GlobalThemeOverrides | undefined)[]): GlobalThemeOverrides;
//#endregion
//#region src/types.d.ts
interface ToNaiveOptions {
  /** Theme key in `resolved.themes` to overlay onto the base; omitted selects base (`:root`). */
  theme?: string | undefined;
  /**
   * Optional live variable overrides (e.g. from `composeTenantTheme` or `applyThemePatch`)
   * layered on top of the selected theme.
   */
  vars?: Readonly<Record<string, string>> | undefined;
  /**
   * Light/dark branch selector for appearance-aware ink and state derivation.
   * Defaults to `resolved.schemes[opts.theme ?? 'base']`, falling back to `'light'`.
   */
  appearance?: 'light' | 'dark' | undefined;
  /**
   * Behavior when a colour resolves to a non-literal value (`var()`, `color-mix()`, etc.).
   * `'throw'` (default) throws `ThemeplyError('BAD_COLOR')`; `'skip'` omits unparseable roles.
   */
  onInvalidColor?: 'throw' | 'skip' | undefined;
  /** Extra per-component / peers overrides, deep-merged over generated overrides. */
  overrides?: GlobalThemeOverrides | undefined;
}
/** Map of breakpoint name -> overrides patch applied when that breakpoint is active. */
type BreakpointOverrides = Readonly<Record<string, GlobalThemeOverrides>>;
//#endregion
//#region src/to-naive.d.ts
/**
 * Builds Naive UI `GlobalThemeOverrides` from a resolved Themeply theme (prefix-agnostic).
 * Resolves roles via canonical token paths so custom CSS variable prefixes work identically.
 */
declare function toNaive(resolved: ResolvedTheme, opts?: ToNaiveOptions): GlobalThemeOverrides;
//#endregion
//#region src/use-naive-theme.d.ts
interface UseNaiveThemeOptions {
  readonly theme?: MaybeRefOrGetter<string | undefined> | undefined;
  readonly vars?: MaybeRefOrGetter<Readonly<Record<string, string>> | undefined> | undefined;
  readonly appearance?: MaybeRefOrGetter<'light' | 'dark' | undefined> | undefined;
  readonly overrides?: MaybeRefOrGetter<GlobalThemeOverrides | undefined> | undefined;
  readonly onInvalidColor?: 'throw' | 'skip' | undefined;
}
/**
 * Reactive Vue composable wrapping `toNaive()` so Naive UI `GlobalThemeOverrides` updates
 * automatically whenever the active theme name or multi-tenant `vars` patch changes.
 */
declare function useNaiveTheme(resolved: MaybeRefOrGetter<ResolvedTheme>, opts?: UseNaiveThemeOptions): ComputedRef<GlobalThemeOverrides>;
//#endregion
//#region src/responsive.d.ts
/**
 * Single-pass merge of `base` overrides with all active breakpoint patches in order.
 */
declare function resolveResponsiveOverrides(base: GlobalThemeOverrides, breakpointOverrides: BreakpointOverrides, activeBreakpoints: readonly string[]): GlobalThemeOverrides;
//#endregion
export { type BreakpointOverrides, type DeriveInput, type ToNaiveOptions, type UseNaiveThemeOptions, deriveInteractionStates, mergeOverrides, resolveResponsiveOverrides, toHex, toNaive, useNaiveTheme };
```
