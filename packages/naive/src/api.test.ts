import { expect, test } from 'vitest'
import type { DeriveInput } from './color'
import type { ToNaiveOptions } from './types'

test('публичная поверхность заморожена (рантайм-экспорты)', async () => {
  const mod = await import('./index')
  expect(Object.keys(mod).sort()).toMatchInlineSnapshot(`
    [
      "deriveInteractionStates",
      "mergeOverrides",
      "resolveResponsiveOverrides",
      "toHex",
      "toNaive",
      "useNaiveTheme",
    ]
  `)
})

test('ToNaiveOptions — публичные поля заморожены', () => {
  const opts: Required<ToNaiveOptions> = {
    theme: 'dark',
    vars: {},
    appearance: 'light',
    onInvalidColor: 'skip',
    overrides: {},
  }
  expect(Object.keys(opts).sort()).toMatchInlineSnapshot(`
    [
      "appearance",
      "onInvalidColor",
      "overrides",
      "theme",
      "vars",
    ]
  `)
})

/**
 * `DeriveInput` — параметр `deriveInteractionStates` (P8.9, findings/P8-naive-color-canon.md
 * §5): та же дисциплина, что `ToNaiveOptions` выше — типизированный литерал ловит tsc
 * excess/missing-property, снапшот ключей ловит переименование.
 */
test('DeriveInput — публичные поля заморожены (typecheck ловит переименование/удаление)', () => {
  const input: Required<DeriveInput> = {
    base: '#008a48',
    appearance: 'light',
    hover: '#007a40',
    pressed: '#0c7a43',
    suppl: '#008a48',
  }
  expect(Object.keys(input).sort()).toMatchInlineSnapshot(`
    [
      "appearance",
      "base",
      "hover",
      "pressed",
      "suppl",
    ]
  `)
})
