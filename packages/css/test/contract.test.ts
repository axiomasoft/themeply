import { mkdtempSync, readFileSync, rmSync, symlinkSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { afterAll, beforeAll, describe, expect, test } from 'vitest'

import { compileTheme } from '@themeply/core/compiler'
import { SEMANTIC_CONTRAST_PAIRS, checkThemeContrast } from '@themeply/colors'

import { buildCss } from '../scripts/build.mjs'
import { genTokens } from '../scripts/gen-tokens.mjs'
import { CSS_CONTRACT } from '../src/contract'
import { defaultTheme } from '../src/theme/default'

const PKG_ROOT = fileURLToPath(new URL('..', import.meta.url))
const DIST_ENTRIES = [
  'index.css',
  'layers.css',
  'layers-tailwind.css',
  'reset.css',
  'base.css',
  'composition.css',
  'blueprints.css',
  'components.css',
  'utilities.css',
]

const LAYER_SOURCE_FILES: Record<string, string[]> = {
  reset: ['_reset-body.css'],
  base: ['_base-body.css'],
  composition: [
    'composition/container.css',
    'composition/stack.css',
    'composition/cluster.css',
    'composition/sidebar.css',
    'composition/center.css',
    'composition/cover.css',
    'composition/switcher.css',
    'composition/grid.css',
  ],
  blueprints: [
    'blueprints/page-shell.css',
    'blueprints/header.css',
    'blueprints/hero.css',
    'blueprints/section.css',
    'blueprints/footer.css',
  ],
  components: [
    'components/btn.css',
    'components/badge.css',
    'components/card.css',
    'components/gradient.css',
  ],
  utilities: ['_utilities-body.css'],
}

const CONTRACT_NAMESPACE_RE =
  /^--(color|spacing|radius|text|font|shadow|ease|duration|gradient)-/

function extractSysVarNames(css: string): Set<string> {
  const names = new Set<string>()
  const re = /var\(\s*(--[a-zA-Z0-9-]+)/g
  let m: RegExpExecArray | null
  while ((m = re.exec(css)) !== null) {
    const name = m[1]!
    if (CONTRACT_NAMESPACE_RE.test(name)) names.add(name)
  }
  return names
}

/**
 * Extracts EVERY `var(--name, fallback)` occurrence per custom-property name so multiple uses
 * in the same layer (including inside multi-arg CSS functions) cannot silently drift.
 */
function extractAllFallbacks(css: string): Map<string, Set<string>> {
  const fallbacks = new Map<string, Set<string>>()
  const re = /var\(\s*(--[a-zA-Z0-9-]+)\s*,\s*/g
  let m: RegExpExecArray | null
  while ((m = re.exec(css)) !== null) {
    const name = m[1]!
    if (!CONTRACT_NAMESPACE_RE.test(name)) continue
    let depth = 1
    let j = re.lastIndex
    while (j < css.length && depth > 0) {
      if (css[j] === '(') depth++
      else if (css[j] === ')') depth--
      j++
    }
    const fallback = css.slice(re.lastIndex, j - 1).trim()
    let set = fallbacks.get(name)
    if (!set) {
      set = new Set<string>()
      fallbacks.set(name, set)
    }
    set.add(fallback)
  }
  return fallbacks
}

let tempRoot = ''

beforeAll(() => {
  tempRoot = mkdtempSync(join(tmpdir(), 'themeply-css-contract-'))
  symlinkSync(join(PKG_ROOT, 'src'), join(tempRoot, 'src'), 'dir')
  buildCss(tempRoot)
})

afterAll(() => {
  if (tempRoot) rmSync(tempRoot, { recursive: true, force: true })
})

describe('@themeply/css — контракт ↔ CSS ↔ CSS_CONTRACT', () => {
  test('каждый sys-var из dist присутствует в CSS_CONTRACT (и наоборот)', () => {
    const usedInDist = new Set<string>()
    for (const entry of DIST_ENTRIES) {
      const css = readFileSync(join(tempRoot, 'dist', entry), 'utf-8')
      for (const name of extractSysVarNames(css)) usedInDist.add(name)
    }
    const contractNames = new Set<string>(CSS_CONTRACT.map((e) => e.varName))

    for (const name of usedInDist) {
      expect(contractNames.has(name), `${name} используется в dist, но нет в CSS_CONTRACT`).toBe(true)
    }
    for (const name of contractNames) {
      expect(usedInDist.has(name), `${name} в CSS_CONTRACT, но не используется в dist`).toBe(true)
    }
  })

  test('CSS_CONTRACT.fallback и usedBy соответствуют фактическому CSS (P-D19)', () => {
    const LAYER_ENTRIES = DIST_ENTRIES.filter(
      (e) => e !== 'index.css' && e !== 'layers.css' && e !== 'layers-tailwind.css',
    )
    const perEntry = new Map<string, { names: Set<string>; fallbacks: Map<string, Set<string>> }>()
    for (const entry of LAYER_ENTRIES) {
      const layer = entry.replace(/\.css$/, '')
      const distCss = readFileSync(join(tempRoot, 'dist', entry), 'utf-8')
      const srcCss = LAYER_SOURCE_FILES[layer]!
        .map((file) => readFileSync(join(PKG_ROOT, 'src', file), 'utf-8'))
        .join('\n')
      perEntry.set(layer, {
        names: extractSysVarNames(distCss),
        fallbacks: extractAllFallbacks(srcCss),
      })
    }

    for (const { varName, fallback, usedBy } of CSS_CONTRACT) {
      const actualUsers = LAYER_ENTRIES.map((e) => e.replace(/\.css$/, '')).filter((layer) =>
        perEntry.get(layer)!.names.has(varName),
      )
      expect(actualUsers.sort(), `usedBy для ${varName} разошёлся с фактическим CSS`).toEqual(
        [...usedBy].sort(),
      )

      for (const layer of usedBy) {
        const seen = perEntry.get(layer)?.fallbacks.get(varName)
        expect(seen && seen.size > 0, `no fallback found for ${varName} in ${layer}`).toBe(true)
        for (const actualFallback of seen!) {
          expect(
            actualFallback,
            `fallback для ${varName} в src/${LAYER_SOURCE_FILES[layer]!.join(', src/')} разошёлся с CSS_CONTRACT`,
          ).toBe(fallback)
        }
      }
    }
  })
})

describe('@themeply/css — дефолт-тема dist/tokens.css', () => {
  test('genTokens: WCAG 2.2 AA и APCA гейты проходят на дефолт-теме, файл записывается во временную директорию', () => {
    const result = genTokens(defaultTheme, tempRoot)
    expect(result.ok, JSON.stringify(result.wcagReports?.filter((r) => r.result.status !== 'pass'))).toBe(true)
    expect(result.wcagReports).toHaveLength(SEMANTIC_CONTRAST_PAIRS.length * 2)
    expect(result.reports).toHaveLength(SEMANTIC_CONTRAST_PAIRS.length * 2)
    expect(result.wcagReports.every((r) => r.result.status === 'pass')).toBe(true)
    expect(result.reports.every((r) => r.pass)).toBe(true)
  })

  test('дефолт-тема проходит checkThemeContrast (SSOT WCAG 2.2 AA + APCA) на light и dark', () => {
    const { resolved } = compileTheme(defaultTheme, { resolve: { refLayer: 'inline' } })
    const lightResult = checkThemeContrast(resolved.vars)
    expect(
      lightResult.pass && lightResult.skipped === 0 && lightResult.indeterminate === 0,
      JSON.stringify(lightResult.wcagReports.filter((r) => r.result.status !== 'pass')),
    ).toBe(true)
    expect(lightResult.apcaPass, JSON.stringify(lightResult.reports.filter((r) => !r.pass))).toBe(true)

    const darkLookup = { ...resolved.vars }
    for (const { varName, value } of resolved.themes.dark ?? []) darkLookup[varName] = value
    const darkResult = checkThemeContrast(darkLookup)
    expect(
      darkResult.pass && darkResult.skipped === 0 && darkResult.indeterminate === 0,
      JSON.stringify(darkResult.wcagReports.filter((r) => r.result.status !== 'pass')),
    ).toBe(true)
    expect(darkResult.apcaPass, JSON.stringify(darkResult.reports.filter((r) => !r.pass))).toBe(true)
  })

  test('SEMANTIC_CONTRAST_PAIRS.fg/bg ⊆ CSS_CONTRACT.varName', () => {
    const contractNames = new Set(CSS_CONTRACT.map((e) => e.varName))
    for (const { fg, bg, label } of SEMANTIC_CONTRAST_PAIRS) {
      expect(contractNames.has(fg), `${label}: fg "${fg}" отсутствует в CSS_CONTRACT`).toBe(true)
      expect(contractNames.has(bg), `${label}: bg "${bg}" отсутствует в CSS_CONTRACT`).toBe(true)
    }
  })

  test('dist/tokens.css начинается с @layer themeply.tokens', () => {
    const css = readFileSync(join(tempRoot, 'dist', 'tokens.css'), 'utf-8')
    expect(css.startsWith('@layer themeply.tokens')).toBe(true)
  })

  test('dist/tokens.css содержит [data-theme="dark"] и color-scheme: dark', () => {
    const css = readFileSync(join(tempRoot, 'dist', 'tokens.css'), 'utf-8')
    expect(css).toContain('[data-theme="dark"]')
    expect(css).toContain('color-scheme: dark')
  })

  test('каждый CSS_CONTRACT[].varName объявлен в dist/tokens.css', () => {
    const css = readFileSync(join(tempRoot, 'dist', 'tokens.css'), 'utf-8')
    for (const { varName } of CSS_CONTRACT) {
      expect(css, `${varName} из CSS_CONTRACT не объявлен в dist/tokens.css`).toMatch(
        new RegExp(`${varName.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}:`),
      )
    }
  })
})
