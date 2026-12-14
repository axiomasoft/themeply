/**
 * `TAILWIND_LAYER_ORDER`/`tailwindLayerPreamble` (P8.15) — @layer-order-statement для
 * потребителей, соседствующих с Tailwind v4 (P-D61/P-D67, findings/P8-css-layers-cli-checks.md
 * §1.2). ЗЕРКАЛО `@themeply/css/src/layers-tailwind.css` — то же перечисление, тот же порядок.
 * Дублируется здесь (не импортируется из `@themeply/css`), потому что `@themeply/tailwind` не
 * тянет `@themeply/css` (zero-dep-дисциплина, P4 инв.8, тот же паттерн, что `THEMEPLY_LAYERS`
 * ↔ `layers.css` в `@themeply/css/src/contract.ts`); дрейф между копиями ловит анти-дрейф-тест
 * `layers.test.ts`.
 */
export const TAILWIND_LAYER_ORDER = [
  'theme',
  'base',
  'themeply.tokens',
  'themeply.reset',
  'themeply.base',
  'themeply.composition',
  'themeply.blueprints',
  'themeply.components',
  'themeply.utilities',
  'components',
  'utilities',
] as const

/**
 * `@layer`-statement, легальный первой строкой любого CSS-файла до всех `@import` (CSS
 * Cascade 5) — фиксирует старшинство Tailwind `base` (Preflight) < `themeply.*` < Tailwind
 * `components`/`utilities`, разблокируя коллидирующие имена (`--radius-*`/`--font-*`/
 * `--text-*`, D5) без снижения приоритета Tailwind-утилит над компонентами Themeply.
 */
export function tailwindLayerPreamble(): string {
  return `@layer ${TAILWIND_LAYER_ORDER.join(', ')};\n`
}
