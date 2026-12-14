# @themeply/tailwind

> Packed `.d.ts` snapshot for public export map entries. Update with `pnpm api-report:update`.

## Export `.`

<!-- types: ./dist/index.d.ts -->

### File `dist/index.d.ts`

```dts
import { ResolvedTheme } from "@themeply/core";

//#region src/bridge.d.ts
interface TailwindAxisVariantSpec {
  readonly attribute: string;
  readonly values: readonly string[];
}
interface TailwindBridgeOptions {
  /** `'all'` = base tokens union all theme patches; `'base'` = base tokens only. Default `'all'`. */
  include?: 'all' | 'base';
  /** Restrict emitted namespaces (subset of `TAILWIND_NAMESPACES`). */
  namespaces?: readonly string[];
  /** Emit leading generated banner comment. Default `true`. */
  banner?: boolean;
  /**
   * `@theme` mode override:
   * - `'reference'` emits literal defaults without generating `:root` custom properties (default for unprefixed themes);
   * - `'inline'` binds Tailwind namespaces cleanly to Themeply CSS vars via `var(--...)` (default when `ResolvedTheme` uses a CSS variable prefix).
   */
  mode?: 'reference' | 'inline';
  /**
   * Emit a Tailwind v4 `@custom-variant dark (...)` directive aligned with `[data-theme="dark"]`
   * (or derived dark schemes / explicit selector string). Default `false`.
   */
  darkVariant?: boolean | string;
  /** HTML attribute driving `[attr="..."]` dark-variant selectors. Default `'data-theme'`. */
  themeAttribute?: string;
  /**
   * Additional multi-axis `@custom-variant` directives keyed by axis name
   * (e.g. `{ density: { attribute: 'data-density', values: ['compact', 'spacious'] } }`).
   */
  axisVariants?: Readonly<Record<string, TailwindAxisVariantSpec>>;
  /**
   * Emit `--<namespace>-*: initial;` resets before Themeply variables (requires non-reference `@theme` block or explicit opt-in).
   * Pass `true` to reset all active namespaces, or an array of specific namespace names.
   */
  resetNamespaces?: boolean | readonly string[];
}
/**
 * Generates a Tailwind v4 `@theme` bridge from a resolved Themeply theme.
 * Resolves roles via canonical unprefixed paths (`N21`) so prefixed Themeply builds map seamlessly
 * to Tailwind v4 utility namespaces via `@theme inline`.
 */
declare function tailwindBridge(resolved: ResolvedTheme, opts?: TailwindBridgeOptions): string;
//#endregion
//#region src/namespaces.d.ts
/**
 * Tailwind v4 `@theme` namespaces recognised for utility generation.
 * Themeply-specific extensions (`gradient`/`z`/`duration`) remain excluded.
 */
declare const TAILWIND_NAMESPACES: readonly ["color", "font-weight", "font", "text-shadow", "text", "tracking", "leading", "breakpoint", "container", "spacing", "radius", "inset-shadow", "drop-shadow", "shadow", "blur", "perspective", "aspect", "ease", "animate"];
//#endregion
//#region src/layers.d.ts
/**
 * `TAILWIND_LAYER_ORDER`/`tailwindLayerPreamble` (P8.15) — @layer-order-statement для
 * потребителей, соседствующих с Tailwind v4 (P-D61/P-D67, findings/P8-css-layers-cli-checks.md
 * §1.2). ЗЕРКАЛО `@themeply/css/src/layers-tailwind.css` — то же перечисление, тот же порядок.
 * Дублируется здесь (не импортируется из `@themeply/css`), потому что `@themeply/tailwind` не
 * тянет `@themeply/css` (zero-dep-дисциплина, P4 инв.8, тот же паттерн, что `THEMEPLY_LAYERS`
 * ↔ `layers.css` в `@themeply/css/src/contract.ts`); дрейф между копиями ловит анти-дрейф-тест
 * `layers.test.ts`.
 */
declare const TAILWIND_LAYER_ORDER: readonly ["theme", "base", "themeply.tokens", "themeply.reset", "themeply.base", "themeply.composition", "themeply.blueprints", "themeply.components", "themeply.utilities", "components", "utilities"];
/**
 * `@layer`-statement, легальный первой строкой любого CSS-файла до всех `@import` (CSS
 * Cascade 5) — фиксирует старшинство Tailwind `base` (Preflight) < `themeply.*` < Tailwind
 * `components`/`utilities`, разблокируя коллидирующие имена (`--radius-*`/`--font-*`/
 * `--text-*`, D5) без снижения приоритета Tailwind-утилит над компонентами Themeply.
 */
declare function tailwindLayerPreamble(): string;
//#endregion
export { TAILWIND_LAYER_ORDER, TAILWIND_NAMESPACES, type TailwindBridgeOptions, tailwindBridge, tailwindLayerPreamble };
```
