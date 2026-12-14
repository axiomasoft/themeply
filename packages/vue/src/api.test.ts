import { expect, test } from 'vitest'
import type { ThemeInitScriptOptions } from './anti-fouc'
import type { UseThemeOptions, UseThemeReturn } from './types'

test('публичная поверхность заморожена (рантайм-экспорты `.`)', async () => {
  const mod = await import('./index')
  expect(Object.keys(mod).sort()).toMatchInlineSnapshot(`
    [
      "SYSTEM_PREFERENCE",
      "THEME_INJECTION_KEY",
      "ThemeplyVueError",
      "createCookieStorage",
      "createThemeState",
      "parseClientHintColorScheme",
      "parseThemeFromCookieHeader",
      "themeplyPlugin",
      "useTheme",
    ]
  `)
})

test('публичная поверхность заморожена (рантайм-экспорты подпути `./anti-fouc`)', async () => {
  const mod = await import('./anti-fouc')
  expect(Object.keys(mod).sort()).toMatchInlineSnapshot(`
    [
      "themeInitScript",
    ]
  `)
})

type Exact<T, Keys extends string> = [Exclude<keyof T, Keys>] extends [never]
  ? [Exclude<Keys, keyof T>] extends [never]
    ? true
    : false
  : false

const useThemeOptionsFrozen: Exact<
  UseThemeOptions,
  | 'themes'
  | 'schemes'
  | 'default'
  | 'storageKey'
  | 'attribute'
  | 'system'
  | 'disableTransition'
  | 'transition'
  | 'runtimeVars'
  | 'target'
  | 'storage'
  | 'media'
> = true

const useThemeReturnFrozen: Exact<
  UseThemeReturn,
  | 'preference'
  | 'theme'
  | 'resolvedTheme'
  | 'system'
  | 'isDark'
  | 'set'
  | 'toggle'
  | 'applyPatch'
  | 'clearPatch'
  | 'init'
  | 'dispose'
> = true

const themeInitScriptOptionsFrozen: Exact<
  ThemeInitScriptOptions,
  'storageKey' | 'attribute' | 'darkTheme' | 'lightTheme' | 'default' | 'themes'
> = true

test('форма публичных типов заморожена (проверяется компилятором)', () => {
  expect([useThemeOptionsFrozen, useThemeReturnFrozen, themeInitScriptOptionsFrozen]).toEqual([true, true, true])
})
