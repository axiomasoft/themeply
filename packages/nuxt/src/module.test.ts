import { defineTheme } from '@themeply/core'
import { compileTheme } from '@themeply/core/compiler'
import { describe, expect, it, vi } from 'vitest'
import {
  FOUNDATION_CSS,
  buildFoucScriptOptions,
  deriveThemeMeta,
  effectiveThemeAttribute,
  shouldPushCss,
  toPublicRuntimeConfig,
} from './internal/normalize'
import { createWatchUpdater } from './internal/watch-updater'

describe('shouldPushCss', () => {
  it('по умолчанию (опция не задана) — вставлять CSS', () => {
    expect(shouldPushCss({})).toBe(true)
  })

  it('css:true — вставлять CSS', () => {
    expect(shouldPushCss({ css: true })).toBe(true)
  })

  it('css:false — НЕ вставлять CSS', () => {
    expect(shouldPushCss({ css: false })).toBe(false)
  })
})

describe('FOUNDATION_CSS', () => {
  it('tokens.css идёт первым, index.css вторым (P2.7 порядок)', () => {
    expect(FOUNDATION_CSS).toEqual(['@themeply/css/tokens.css', '@themeply/css/index.css'])
  })
})

describe('toPublicRuntimeConfig', () => {
  it('пробрасывает storageKey/default/themes/schemes/attribute как есть', () => {
    expect(
      toPublicRuntimeConfig({
        storageKey: 'my-theme',
        default: 'dark',
        themes: ['light', 'dark', 'contrast'],
        schemes: { contrast: 'dark' },
        attribute: 'data-mode',
      }),
    ).toEqual({
      storageKey: 'my-theme',
      default: 'dark',
      themes: ['light', 'dark', 'contrast'],
      schemes: { contrast: 'dark' },
      attribute: 'data-mode',
    })
  })

  it("пустые опции → fallback на MODULE_DEFAULTS, default: ''", () => {
    expect(toPublicRuntimeConfig({})).toEqual({
      storageKey: 'themeply-theme',
      default: '',
      themes: ['light', 'dark'],
      schemes: {},
      attribute: 'data-theme',
    })
  })

  it('synchronizes attribute from serialize.themeAttribute and auto-derives themes/schemes', () => {
    const compiled = compileTheme(
      defineTheme({
        base: { color: { bg: { page: '#fff' } } },
        themes: {
          dark: { color: { bg: { page: '#111' } } },
          midnight: { color: { bg: { page: '#050510' } } },
        },
        schemes: { midnight: 'dark' },
      }),
    )
    const derived = deriveThemeMeta(compiled.resolved)
    const cfg = toPublicRuntimeConfig({ serialize: { themeAttribute: 'data-brand-theme' } }, derived)
    expect(effectiveThemeAttribute({ serialize: { themeAttribute: 'data-brand-theme' } })).toBe('data-brand-theme')
    expect(cfg.attribute).toBe('data-brand-theme')
    expect(cfg.themes).toEqual(['light', 'dark', 'midnight'])
    expect(cfg.schemes).toEqual({ dark: 'dark', midnight: 'dark' })
  })
})

describe('buildFoucScriptOptions', () => {
  it('пробрасывает storageKey/attribute/default/themes как есть', () => {
    expect(
      buildFoucScriptOptions({
        storageKey: 'my-theme',
        attribute: 'data-mode',
        default: 'dark',
        themes: ['light', 'dark', 'contrast'],
      }),
    ).toEqual({
      storageKey: 'my-theme',
      attribute: 'data-mode',
      default: 'dark',
      themes: ['light', 'dark', 'contrast'],
    })
  })

  it('пустые опции → storageKey/attribute/themes падают на MODULE_DEFAULTS, default остаётся undefined', () => {
    expect(buildFoucScriptOptions({})).toEqual({
      storageKey: 'themeply-theme',
      attribute: 'data-theme',
      default: undefined,
      themes: ['light', 'dark'],
    })
  })

  it('themes уходит в скрипт тем же набором, что и в runtimeConfig', () => {
    const options = { themes: ['light', 'dark', 'contrast'] }
    expect(buildFoucScriptOptions(options).themes).toEqual(toPublicRuntimeConfig(options).themes)
  })
})

describe('createWatchUpdater (N17 error-safe HMR)', () => {
  it('preserves last-good CSS on compile failure and updateTemplates failure', async () => {
    let failCompile = true
    let failTemplates = false
    const updateTemplates = vi.fn(async () => {
      if (failTemplates) throw new Error('template write failed')
    })

    const updater = createWatchUpdater({
      initialCss: ':root { --a: 1; }',
      buildCss: async () => {
        if (failCompile) throw new Error('syntax error')
        return ':root { --a: 2; }'
      },
      updateTemplates,
    })

    // Compile error keeps initialCss without calling updateTemplates
    expect(await updater.refresh()).toBe(false)
    expect(await updater.getCss()).toBe(':root { --a: 1; }')
    expect(updateTemplates).not.toHaveBeenCalled()

    // Template update error rolls back cachedCss
    failCompile = false
    failTemplates = true
    await expect(updater.refresh()).rejects.toThrow('template write failed')
    expect(await updater.getCss()).toBe(':root { --a: 1; }')

    // Valid edit commits new CSS cleanly
    failTemplates = false
    expect(await updater.refresh()).toBe(true)
    expect(await updater.getCss()).toBe(':root { --a: 2; }')
  })

  it('coalesces overlapping refresh() calls via single-flight queue', async () => {
    let version = 0
    const buildCalls = vi.fn()
    const updater = createWatchUpdater({
      initialCss: ':root { --v: 0; }',
      buildCss: async () => {
        buildCalls()
        const cur = version
        await new Promise((r) => setTimeout(r, 15))
        return `:root { --v: ${cur}; }`
      },
      updateTemplates: async () => {},
    })

    version = 1
    const p1 = updater.refresh()
    version = 2
    const p2 = updater.refresh()
    const p3 = updater.refresh()

    const results = await Promise.all([p1, p2, p3])
    expect(results).toEqual([true, true, true])
    expect(buildCalls).toHaveBeenCalledTimes(2)
    expect(await updater.getCss()).toBe(':root { --v: 2; }')
  })

  it('deriveThemeMeta respects dark base schemes and propagates custom darkTheme/lightTheme', () => {
    const compiled = compileTheme(
      defineTheme({
        base: { color: { bg: { page: '#09090b' } } },
        themes: {
          day: { color: { bg: { page: '#ffffff' } } },
          night: { color: { bg: { page: '#000000' } } },
        },
        schemes: { base: 'dark', day: 'light', night: 'dark' },
      }),
    )
    const derived = deriveThemeMeta(compiled.resolved)
    expect(derived.themes).toEqual(['dark', 'day', 'night'])
    expect(derived.darkTheme).toBe('night')
    expect(derived.lightTheme).toBe('day')

    const cfg = toPublicRuntimeConfig({}, derived)
    expect(cfg.darkTheme).toBe('night')
    expect(cfg.lightTheme).toBe('day')
    const foucOpts = buildFoucScriptOptions({}, derived)
    expect(foucOpts.darkTheme).toBe('night')
    expect(foucOpts.lightTheme).toBe('day')
  })
})
