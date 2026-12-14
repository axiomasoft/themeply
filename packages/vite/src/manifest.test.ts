import { mkdtempSync, readFileSync, rmSync } from 'node:fs'
import { join } from 'node:path'
import { tmpdir } from 'node:os'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { defineTheme } from '@themeply/core'
import { themeInitScript } from '@themeply/core/anti-fouc'
import { themeply } from './index'
import { toPosixPath } from './artifacts'

function makeTheme() {
  return defineTheme({
    base: { color: { bg: { page: 'oklch(0.99 0 0)' } } },
    themes: { dark: { color: { bg: { page: 'oklch(0.2 0 0)' } } } },
  })
}

function callWith(hook: unknown, thisArg: unknown, ...args: unknown[]): unknown {
  return (hook as (...a: unknown[]) => unknown).apply(thisArg, args)
}

describe('delivery artifacts (P3.3)', () => {
  const dirs: string[] = []
  afterEach(() => {
    for (const dir of dirs) rmSync(dir, { recursive: true, force: true })
    dirs.length = 0
  })

  it('writes PHP-readable manifest and CSP when artifacts enabled', async () => {
    const root = mkdtempSync(join(tmpdir(), 'themeply-manifest-'))
    dirs.push(root)
    const plugin = themeply({
      theme: makeTheme(),
      artifacts: true,
      injectFouc: true,
    })
    callWith(plugin.configResolved, undefined, { root })

    await callWith(plugin.buildStart, { error: vi.fn() })

    const manifest = JSON.parse(
      readFileSync(join(root, '.themeply/manifest.json'), 'utf8'),
    ) as { schemaVersion: number; owner: string; fingerprint: string; css: { sha256: string } }
    expect(manifest.schemaVersion).toBe(1)
    expect(manifest.owner).toBe('@themeply/vite')
    expect(manifest.fingerprint).toMatch(/^[0-9a-f]{16}$/)

    const csp = JSON.parse(readFileSync(join(root, '.themeply/csp.json'), 'utf8')) as {
      script: { cspSha256: string; content: string; directive: string }
    }
    expect(csp.script.cspSha256).toBeTruthy()
    expect(csp.script.content).toContain('document.documentElement')
    expect(csp.script.directive).toBe(`'sha256-${csp.script.cspSha256}'`)
    expect(themeInitScript()).toContain('document.documentElement')
  })

  it('emits csp.json when artifacts.csp is enabled even with injectFouc: false', async () => {
    const root = mkdtempSync(join(tmpdir(), 'themeply-csp-no-inject-'))
    dirs.push(root)
    const plugin = themeply({
      theme: makeTheme(),
      injectFouc: false,
      artifacts: { csp: { attribute: 'data-mode', storageKey: null } },
    })
    callWith(plugin.configResolved, undefined, { root })
    await callWith(plugin.buildStart, { error: vi.fn() })

    expect(plugin.transformIndexHtml).toBeTypeOf('function')
    expect(callWith(plugin.transformIndexHtml, undefined)).toBeUndefined()

    const csp = JSON.parse(readFileSync(join(root, '.themeply/csp.json'), 'utf8')) as {
      storageKey: string | null
      attribute: string
      script: { content: string; directive: string }
    }
    expect(csp.storageKey).toBeNull()
    expect(csp.attribute).toBe('data-mode')
    expect(csp.script.content).not.toContain('localStorage')
    expect(csp.script.directive).toMatch(/^'sha256-/)
  })

  it('HMR refresh updates manifest fingerprint after theme change', async () => {
    const root = mkdtempSync(join(tmpdir(), 'themeply-hmr-manifest-'))
    dirs.push(root)
    const tokenPath = join(root, 'theme.config.ts')
    let generation = 0
    const plugin = themeply({
      theme: () => {
        generation += 1
        return defineTheme({
          base: {
            color: {
              bg: { page: generation === 1 ? 'oklch(0.99 0 0)' : 'oklch(0.95 0.02 0)' },
            },
          },
        })
      },
      tokensFiles: [tokenPath],
      artifacts: { debounceMs: 0 },
    })
    callWith(plugin.configResolved, undefined, { root })
    await callWith(plugin.buildStart, { error: vi.fn() })

    const readFingerprint = () =>
      JSON.parse(readFileSync(join(root, '.themeply/manifest.json'), 'utf8')).fingerprint as string

    const first = readFingerprint()
    generation = 1
    const mod = { url: '/virtual:themeply.css' }
    const environment = {
      moduleGraph: { getModuleById: vi.fn(() => mod), invalidateModule: vi.fn() },
    }
    await callWith(plugin.hotUpdate, { environment }, { file: tokenPath, server: {} })
    const second = readFingerprint()
    expect(second).not.toBe(first)
  })
})

describe('toPosixPath', () => {
  it('converts Windows separators so the manifest is platform independent', () => {
    expect(toPosixPath('.themeply\\theme.css', '\\')).toBe('.themeply/theme.css')
    expect(toPosixPath('.themeply/theme.css', '/')).toBe('.themeply/theme.css')
  })
})
