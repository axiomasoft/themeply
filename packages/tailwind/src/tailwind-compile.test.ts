import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { defineTheme, resolveTheme, serializeThemeCss } from '@themeply/core'
import { compile } from '@tailwindcss/node'
import { describe, expect, test } from 'vitest'
import { tailwindBridge } from './bridge'

const FIXTURES_DIR = join(import.meta.dirname, '..', 'test', 'fixtures')

function fixtureTheme() {
  return defineTheme({
    base: {
      color: { action: { primary: 'oklch(0.55 0.15 155)' } },
    },
    themes: {
      dark: { color: { action: { primary: 'oklch(0.75 0.15 155)' } } },
    },
  })
}

async function withFixtureDir<T>(
  opts: { prefix?: string } | undefined,
  fn: (dir: string) => Promise<T>,
): Promise<T> {
  const dir = mkdtempSync(join(tmpdir(), 'themeply-tailwind-compile-'))
  try {
    const resolved = resolveTheme(fixtureTheme(), opts)
    writeFileSync(join(dir, 'input.css'), readFileSync(join(FIXTURES_DIR, 'input.css'), 'utf8'))
    writeFileSync(join(dir, 'bridge.css'), tailwindBridge(resolved))
    writeFileSync(join(dir, 'tokens.css'), serializeThemeCss(resolved))
    return await fn(dir)
  } finally {
    rmSync(dir, { recursive: true, force: true })
  }
}

describe('tailwindBridge — real Tailwind 4.3.2 compile-смок (@theme reference & prefixed @theme inline)', () => {
  test('утилита получает `var(--x, <литерал>)`, Themeply-переменная НЕ эмитится Tailwind-ом', async () => {
    await withFixtureDir(undefined, async (dir) => {
      const inputCss = readFileSync(join(dir, 'input.css'), 'utf8')
      const result = await compile(inputCss, { base: dir, onDependency: () => {} })
      const out = result.build(['bg-action-primary'])

      expect(out).toMatch(
        /\.bg-action-primary\s*{\s*background-color:\s*var\(--color-action-primary,\s*oklch\(0\.55 0\.15 155\)\);?\s*}/,
      )

      const themeLayerStart = out.indexOf('@layer theme {')
      const nextLayerStart = out.indexOf('@layer base {', themeLayerStart)
      expect(themeLayerStart).toBeGreaterThanOrEqual(0)
      expect(nextLayerStart).toBeGreaterThan(themeLayerStart)
      expect(out.slice(themeLayerStart, nextLayerStart)).not.toContain('--color-action-primary')

      expect(out).toContain('[data-theme="dark"]')
      expect(out).toMatch(/\[data-theme="dark"\]\s*{[^}]*--color-action-primary:\s*oklch\(0\.75 0\.15 155\)/)
    })
  })

  test('prefixed theme resolves utilities to var(--acme-color-*) cleanly in real Tailwind compile', async () => {
    await withFixtureDir({ prefix: 'acme' }, async (dir) => {
      const inputCss = readFileSync(join(dir, 'input.css'), 'utf8')
      const result = await compile(inputCss, { base: dir, onDependency: () => {} })
      const out = result.build(['bg-action-primary'])

      expect(out).toMatch(/\.bg-action-primary\s*{\s*background-color:\s*var\(--acme-color-action-primary\);?\s*}/)
      expect(out).toContain('--acme-color-action-primary: oklch(0.55 0.15 155)')
      expect(out).toContain('--acme-color-action-primary: oklch(0.75 0.15 155)')
    })
  })
})
