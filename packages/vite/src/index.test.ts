import { mkdtempSync, readFileSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { defineTheme, defineTokens } from '@themeply/core'
import { themeply } from './index'
import type { Plugin } from 'vite'
import type { ThemeplyViteOptions } from './types'

/** Минимальная тема для тестов — одна база, без доп. тем. */
function makeTheme() {
  const palette = defineTokens('color', { neutral: { 0: 'oklch(0.99 0 0)' } })
  return defineTheme({
    base: { color: { bg: { page: palette.neutral[0] } } },
  })
}

/**
 * Хелперы приведения хук-полей плагина к вызываемой форме: Vite типизирует хуки как
 * `ObjectHook<Fn>` (голая функция ИЛИ `{handler}`-обёртка с фильтрами) — здесь везде голая
 * функция (как в Code Guidance), но точный `this`-контекст (`PluginContext`) избыточен для
 * теста; приводим свободно через `unknown`.
 */
type AnyFn = (...args: unknown[]) => unknown
function asFn(hook: unknown): AnyFn {
  return hook as AnyFn
}
function callWith(hook: unknown, thisArg: unknown, ...args: unknown[]): unknown {
  return (hook as (...a: unknown[]) => unknown).apply(thisArg, args)
}

function makePlugin(overrides: Partial<ThemeplyViteOptions> = {}): Plugin {
  return themeply({ theme: makeTheme(), ...overrides })
}

describe('themeply() — фабрика', () => {
  it('без `theme` бросает', () => {
    // @ts-expect-error — теста ради: theme обязателен
    expect(() => themeply({})).toThrow('`theme` option is required')
  })
})

describe('resolveId', () => {
  it('публичный id → resolved-id с ведущим \\0', () => {
    const plugin = makePlugin()
    expect(asFn(plugin.resolveId)('virtual:themeply.css')).toBe('\0virtual:themeply.css')
  })

  it('чужой id → undefined', () => {
    const plugin = makePlugin()
    expect(asFn(plugin.resolveId)('some/other/id.css')).toBeUndefined()
  })

  it('кастомный `virtualId` меняет публичный/resolved id', () => {
    const plugin = makePlugin({ virtualId: 'virtual:my-theme.css' })
    expect(asFn(plugin.resolveId)('virtual:my-theme.css')).toBe('\0virtual:my-theme.css')
    expect(asFn(plugin.resolveId)('virtual:themeply.css')).toBeUndefined()
  })
})

describe('load', () => {
  it('resolved-id → CSS с @layer themeply.tokens и :root', async () => {
    const plugin = makePlugin()
    const css = await asFn(plugin.load)('\0virtual:themeply.css')
    expect(css).toContain('@layer themeply.tokens')
    expect(css).toContain(':root')
  })

  it('чужой id → undefined', async () => {
    const plugin = makePlugin()
    expect(await asFn(plugin.load)('/some/other.css')).toBeUndefined()
  })

  it('повторный load без инвалидации переиспользует последнюю доставку (один compile)', async () => {
    const themeFactory = vi.fn(() => makeTheme())
    const plugin = themeply({ theme: themeFactory })
    await asFn(plugin.load)('\0virtual:themeply.css')
    await asFn(plugin.load)('\0virtual:themeply.css')
    expect(themeFactory).toHaveBeenCalledTimes(1)
  })

  it('resolve failure reports THEMEPLY_BAD_VALUE through this.error, not message parsing', async () => {
    const plugin = themeply({
      theme: defineTheme({ base: { space: { 4: 16 as unknown as string } } }),
    })
    const error = vi.fn((message: string): never => {
      throw new Error(message)
    })
    await expect(callWith(plugin.load, { error }, '\0virtual:themeply.css')).rejects.toThrow(/THEMEPLY_BAD_VALUE/)
    expect(error).toHaveBeenCalledTimes(1)
    expect(String(error.mock.calls[0]?.[0])).toContain('THEMEPLY_BAD_VALUE')
    expect(String(error.mock.calls[0]?.[0])).toContain('error')
  })
})

describe('configResolved — резолв tokensFiles', () => {
  it('относительный tokensFiles резолвится в абсолютный путь от config.root (D3)', async () => {
    const plugin = makePlugin({ tokensFiles: ['./theme.config.ts'] })
    const mod = { url: '/virtual:themeply.css' }
    const environment = {
      moduleGraph: { getModuleById: vi.fn(() => mod), invalidateModule: vi.fn() },
    }
    callWith(plugin.configResolved, undefined, { root: '/proj' })

    // hotUpdate({file}) Vite всегда даёт абсолютный путь — до фикса D3 это никогда не матчилось.
    const result = await callWith(plugin.hotUpdate, { environment }, {
      file: '/proj/theme.config.ts',
      server: {},
    })

    expect(environment.moduleGraph.invalidateModule).toHaveBeenCalledWith(mod)
    expect(result).toEqual([mod])
  })
})

describe('hotUpdate', () => {
  function fakeEnvironment(mod: { url: string } | undefined) {
    return {
      moduleGraph: {
        getModuleById: vi.fn(() => mod),
        invalidateModule: vi.fn(),
      },
    }
  }

  function withResolvedRoot(plugin: Plugin, root: string): Plugin {
    callWith(plugin.configResolved, undefined, { root })
    return plugin
  }

  it('файл ∈ tokensFiles: invalidateModule + возвращает [mod] (P-D55, supersedes P-D26)', async () => {
    const plugin = withResolvedRoot(
      makePlugin({ tokensFiles: ['/proj/tokens/theme.ts'] }),
      '/proj',
    )
    const mod = { url: '/@id/__x00__virtual:themeply.css' }
    const environment = fakeEnvironment(mod)

    const result = await callWith(plugin.hotUpdate, { environment }, {
      file: '/proj/tokens/theme.ts',
      server: {},
    })

    expect(environment.moduleGraph.getModuleById).toHaveBeenCalledWith('\0virtual:themeply.css')
    expect(environment.moduleGraph.invalidateModule).toHaveBeenCalledWith(mod)
    expect(result).toEqual([mod])
  })

  it('файл не из tokensFiles — no-op (undefined, invalidateModule не зовётся)', async () => {
    const plugin = withResolvedRoot(
      makePlugin({ tokensFiles: ['/proj/tokens/theme.ts'] }),
      '/proj',
    )
    const environment = fakeEnvironment({ url: '/virtual:themeply.css' })

    const result = await callWith(plugin.hotUpdate, { environment }, {
      file: '/proj/other-file.ts',
      server: {},
    })

    expect(result).toBeUndefined()
    expect(environment.moduleGraph.invalidateModule).not.toHaveBeenCalled()
  })

  it('без tokensFiles — HMR неактивен, любой файл — no-op', async () => {
    const plugin = withResolvedRoot(makePlugin(), '/proj')
    const environment = fakeEnvironment({ url: '/virtual:themeply.css' })

    const result = await callWith(plugin.hotUpdate, { environment }, {
      file: '/proj/tokens/theme.ts',
      server: {},
    })

    expect(result).toBeUndefined()
  })

  it('модуль ещё не в графе (никто не импортировал virtual) — no-op без падения', async () => {
    const plugin = withResolvedRoot(
      makePlugin({ tokensFiles: ['/proj/tokens/theme.ts'] }),
      '/proj',
    )
    const environment = fakeEnvironment(undefined)

    await expect(
      callWith(plugin.hotUpdate, { environment }, {
        file: '/proj/tokens/theme.ts',
        server: {},
      }),
    ).resolves.toBeUndefined()
  })
})

describe('transformIndexHtml', () => {
  it('injectFouc:true → script-tag head-prepend с IIFE', () => {
    const plugin = makePlugin({ injectFouc: true })
    const result = asFn(plugin.transformIndexHtml)()
    expect(result).toEqual([
      expect.objectContaining({
        tag: 'script',
        injectTo: 'head-prepend',
        children: expect.stringContaining('document.documentElement'),
      }),
    ])
  })

  it('injectFouc с опциями — проброс в themeInitScript', () => {
    const plugin = makePlugin({ injectFouc: { attribute: 'data-mode' } })
    const result = asFn(plugin.transformIndexHtml)() as Array<{ children: string }>
    expect(result[0]?.children).toContain('data-mode')
  })

  it('injectFouc with nonce sets nonce attribute on inline script tag', () => {
    const plugin = makePlugin({ injectFouc: { nonce: 'csp-nonce-123' } })
    const result = asFn(plugin.transformIndexHtml)() as Array<{ attrs?: Record<string, string>; children: string }>
    expect(result[0]?.attrs).toEqual({ nonce: 'csp-nonce-123' })
  })

  it('без injectFouc — undefined', () => {
    const plugin = makePlugin()
    expect(asFn(plugin.transformIndexHtml)()).toBeUndefined()
  })

  it('auto-derives attribute, themes, and darkTheme from serialize/theme and registers tokensFiles in buildStart', async () => {
    const customTheme = defineTheme({
      base: { color: { bg: { page: '#ffffff' } } },
      themes: { night: { color: { bg: { page: '#09090b' } } } },
      schemes: { night: 'dark' },
    })
    const addWatchFile = vi.fn()
    const plugin = themeply({
      theme: customTheme,
      tokensFiles: ['./theme/tokens.ts'],
      serialize: { themeAttribute: 'data-mode' },
      injectFouc: true,
      extensions: [
        {
          name: 'ext-stamp',
          version: '1.0.0',
          apiVersion: 1,
          stage: 'transform',
          capability: 'transform',
          cacheKey: 'stamp-v1',
          deterministic: true,
          transform: (r) => r,
        },
      ],
    })
    callWith(plugin.configResolved, undefined, { root: '/proj' })
    await callWith(plugin.buildStart, { addWatchFile, error: (m: string) => { throw new Error(m) } })
    expect(addWatchFile).toHaveBeenCalledWith('/proj/theme/tokens.ts')

    const tags = asFn(plugin.transformIndexHtml)() as Array<{ children: string }>
    expect(tags[0]?.children).toContain('data-mode')
    expect(tags[0]?.children).toContain('night')
  })
})

describe('single-flight controller, HMR error recovery & aliasesCacheKey (F02, N11-N13)', () => {
  const dirs: string[] = []
  afterEach(() => {
    for (const dir of dirs) rmSync(dir, { recursive: true, force: true })
    dirs.length = 0
  })

  it('coalesces overlapping multi-env hotUpdate calls and preserves lastGood across compile errors', async () => {
    const root = mkdtempSync(join(tmpdir(), 'themeply-vite-ctrl-'))
    dirs.push(root)
    let broken = false
    let accent = 'oklch(0.6 0.15 155)'
    const compileCalls = vi.fn()
    const plugin = themeply({
      theme: () => {
        compileCalls()
        if (broken) {
          return defineTheme({ base: { space: { 4: 16 as unknown as string } } })
        }
        return defineTheme({
          base: { color: { bg: { page: accent } } },
        })
      },
      tokensFiles: ['./tokens.ts'],
      artifacts: { debounceMs: 10 },
    })

    callWith(plugin.configResolved, undefined, { root })
    const mod = { url: '/virtual:themeply.css' }
    const clientEnv = { moduleGraph: { getModuleById: vi.fn(() => mod), invalidateModule: vi.fn() } }
    const ssrEnv = { moduleGraph: { getModuleById: vi.fn(() => mod), invalidateModule: vi.fn() } }

    const initialCss = await asFn(plugin.load)('\0virtual:themeply.css')
    expect(initialCss).toContain('oklch(0.6 0.15 155)')

    // Multi-env hotUpdate for the same file within debounce window compiles once.
    accent = 'oklch(0.7 0.15 200)'
    const beforeHmrCalls = compileCalls.mock.calls.length
    const tokenFile = join(root, 'tokens.ts')
    await Promise.all([
      callWith(plugin.hotUpdate, { environment: clientEnv }, { file: tokenFile, server: {} }),
      callWith(plugin.hotUpdate, { environment: ssrEnv }, { file: tokenFile, server: {} }),
    ])
    expect(compileCalls.mock.calls.length - beforeHmrCalls).toBe(1)
    expect(clientEnv.moduleGraph.invalidateModule).toHaveBeenCalledWith(mod)
    expect(ssrEnv.moduleGraph.invalidateModule).toHaveBeenCalledWith(mod)

    const updatedCss = await asFn(plugin.load)('\0virtual:themeply.css')
    expect(updatedCss).toContain('oklch(0.7 0.15 200)')

    // Broken edit surfaces via this.error WITHOUT clobbering lastGood CSS.
    broken = true
    const error = vi.fn((msg: string): never => {
      throw new Error(msg)
    })
    await expect(
      callWith(plugin.hotUpdate, { environment: clientEnv, error }, { file: tokenFile, server: {} }),
    ).rejects.toThrow(/THEMEPLY_BAD_VALUE/)
    expect(await asFn(plugin.load)('\0virtual:themeply.css')).toBe(updatedCss)

    // Subsequent valid edit recovers cleanly.
    broken = false
    accent = 'oklch(0.5 0.12 260)'
    await callWith(plugin.hotUpdate, { environment: clientEnv }, { file: tokenFile, server: {} })
    expect(await asFn(plugin.load)('\0virtual:themeply.css')).toContain('oklch(0.5 0.12 260)')
  })

  it('forwards aliasesCacheKey cleanly', async () => {
    const plugin = themeply({
      theme: makeTheme(),
      resolve: { aliases: () => null },
      aliasesCacheKey: 'custom-alias-v1',
    })
    const css = await asFn(plugin.load)('\0virtual:themeply.css')
    expect(css).toContain(':root')
  })

  it('client.d.ts declares ?inline virtual import as string', () => {
    const dts = readFileSync(new URL('../client.d.ts', import.meta.url), 'utf8')
    expect(dts).toContain("declare module 'virtual:themeply.css?inline'")
  })
})
