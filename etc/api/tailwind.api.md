# @themeon/tailwind

> Packed `.d.ts` snapshot for public export map entries. Update with `pnpm api-report:update`.

## Export `.`

<!-- types: ./dist/index.d.ts -->

### File `dist/index.d.ts`

```dts
import { ResolvedTheme } from "@themeon/core";

//#region src/bridge.d.ts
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
   * - `'inline'` binds Tailwind namespaces cleanly to ThemeOn CSS vars via `var(--...)` (default when `ResolvedTheme` uses a CSS variable prefix).
   */
  mode?: 'reference' | 'inline';
  /**
   * Emit a Tailwind v4 `@custom-variant dark (...)` directive aligned with `[data-theme="dark"]`
   * (or derived dark schemes / explicit selector string). Default `false`.
   */
  darkVariant?: boolean | string;
  /**
   * Emit `--<namespace>-*: initial;` resets before ThemeOn variables (requires non-reference `@theme` block or explicit opt-in).
   * Pass `true` to reset all active namespaces, or an array of specific namespace names.
   */
  resetNamespaces?: boolean | readonly string[];
}
/**
 * Generates a Tailwind v4 `@theme` bridge from a resolved ThemeOn theme.
 * Resolves roles via canonical unprefixed paths (`N21`) so prefixed ThemeOn builds map seamlessly
 * to Tailwind v4 utility namespaces via `@theme inline`.
 */
declare function tailwindBridge(resolved: ResolvedTheme, opts?: TailwindBridgeOptions): string;
//#endregion
//#region src/namespaces.d.ts
/**
 * Tailwind v4 `@theme` namespaces recognised for utility generation.
 * ThemeOn-specific extensions (`gradient`/`z`/`duration`) remain excluded.
 */
declare const TAILWIND_NAMESPACES: readonly ["color", "font-weight", "font", "text-shadow", "text", "tracking", "leading", "breakpoint", "container", "spacing", "radius", "inset-shadow", "drop-shadow", "shadow", "blur", "perspective", "aspect", "ease", "animate"];
//#endregion
//#region src/layers.d.ts
/**
 * `TAILWIND_LAYER_ORDER`/`tailwindLayerPreamble` (P8.15) — @layer-order-statement для
 * потребителей, соседствующих с Tailwind v4 (P-D61/P-D67, findings/P8-css-layers-cli-checks.md
 * §1.2). ЗЕРКАЛО `@themeon/css/src/layers-tailwind.css` — то же перечисление, тот же порядок.
 * Дублируется здесь (не импортируется из `@themeon/css`), потому что `@themeon/tailwind` не
 * тянет `@themeon/css` (zero-dep-дисциплина, P4 инв.8, тот же паттерн, что `THEMEON_LAYERS`
 * ↔ `layers.css` в `@themeon/css/src/contract.ts`); дрейф между копиями ловит анти-дрейф-тест
 * `layers.test.ts`.
 */
declare const TAILWIND_LAYER_ORDER: readonly ["theme", "base", "themeon.tokens", "themeon.reset", "themeon.base", "themeon.composition", "themeon.blueprints", "themeon.components", "themeon.utilities", "components", "utilities"];
/**
 * `@layer`-statement, легальный первой строкой любого CSS-файла до всех `@import` (CSS
 * Cascade 5) — фиксирует старшинство Tailwind `base` (Preflight) < `themeon.*` < Tailwind
 * `components`/`utilities`, разблокируя коллидирующие имена (`--radius-*`/`--font-*`/
 * `--text-*`, D5) без снижения приоритета Tailwind-утилит над компонентами ThemeOn.
 */
declare function tailwindLayerPreamble(): string;
//#endregion
export { TAILWIND_LAYER_ORDER, TAILWIND_NAMESPACES, type TailwindBridgeOptions, tailwindBridge, tailwindLayerPreamble };
```
