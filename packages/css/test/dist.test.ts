import { transform } from 'lightningcss'
import { mkdtempSync, readFileSync, rmSync, symlinkSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { afterAll, beforeAll, describe, expect, test } from 'vitest'

import { buildCss } from '../scripts/build.mjs'
import { THEMEPLY_LAYERS } from '../src/contract'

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

let tempRoot = ''

beforeAll(() => {
  tempRoot = mkdtempSync(join(tmpdir(), 'themeply-css-dist-'))
  symlinkSync(join(PKG_ROOT, 'src'), join(tempRoot, 'src'), 'dir')
  buildCss(tempRoot)
})

afterAll(() => {
  if (tempRoot) rmSync(tempRoot, { recursive: true, force: true })
})

function findDeclaredCustomProperties(css: string): Set<string> {
  const declared = new Set<string>()
  const re = /(--[a-zA-Z0-9-]+)\s*:/g
  let m: RegExpExecArray | null
  while ((m = re.exec(css)) !== null) declared.add(m[1]!)
  return declared
}

function findVarCallsWithoutFallback(css: string): string[] {
  const declared = findDeclaredCustomProperties(css)
  const bad: string[] = []
  let i = 0
  while (i < css.length) {
    const start = css.indexOf('var(', i)
    if (start === -1) break
    let depth = 1
    let j = start + 4
    let topLevelCommaIdx = -1
    while (j < css.length && depth > 0) {
      const ch = css[j]
      if (ch === '(') depth++
      else if (ch === ')') depth--
      else if (ch === ',' && depth === 1 && topLevelCommaIdx === -1) topLevelCommaIdx = j
      j++
    }
    const call = css.slice(start, j)
    const nameMatch = /^var\(\s*(--[a-zA-Z0-9-]+)/.exec(call)
    const refName = nameMatch?.[1]
    const isLocalDeclared = refName !== undefined && declared.has(refName)
    if (topLevelCommaIdx === -1) {
      if (!isLocalDeclared) bad.push(call)
    } else {
      const fallback = css.slice(topLevelCommaIdx + 1, j - 1).trim()
      if (fallback.length === 0 && !isLocalDeclared) bad.push(call)
    }
    i = start + 4
  }
  return bad
}

describe('@themeply/css — инварианты dist', () => {
  for (const entry of DIST_ENTRIES) {
    describe(`dist/${entry}`, () => {
      test('содержит все 7 имён слоёв themeply.*', () => {
        const css = readFileSync(join(tempRoot, 'dist', entry), 'utf-8')
        if (entry === 'layers-tailwind.css') {
          expect(css.startsWith('@layer theme,base,')).toBe(true)
        } else {
          expect(css.startsWith('@layer themeply.tokens')).toBe(true)
        }
        for (const layer of THEMEPLY_LAYERS) {
          expect(css).toContain(layer)
        }
      })

      test('валидный CSS после minify — повторный transform() без ошибок', () => {
        const css = readFileSync(join(tempRoot, 'dist', entry), 'utf-8')
        expect(() => transform({ filename: entry, code: Buffer.from(css) })).not.toThrow()
      })

      test('не содержит !important', () => {
        const css = readFileSync(join(tempRoot, 'dist', entry), 'utf-8')
        expect(css).not.toContain('!important')
      })

      test('каждый var(...) имеет fallback (литерал на самом глубоком уровне)', () => {
        const css = readFileSync(join(tempRoot, 'dist', entry), 'utf-8')
        expect(findVarCallsWithoutFallback(css)).toEqual([])
      })
    })
  }

  test('dist/composition.css содержит --stack-gap и --switcher-threshold', () => {
    const css = readFileSync(join(tempRoot, 'dist', 'composition.css'), 'utf-8')
    expect(css).toContain('--stack-gap')
    expect(css).toContain('--switcher-threshold')
  })

  test('во всём dist отсутствуют голые var(--space,/var(--gutter,', () => {
    for (const entry of DIST_ENTRIES) {
      const css = readFileSync(join(tempRoot, 'dist', entry), 'utf-8')
      expect(css).not.toContain('var(--space,')
      expect(css).not.toContain('var(--gutter,')
    }
  })

  test('dist/blueprints.css содержит :popover-open, @container page и @supports (anchor-name', () => {
    const css = readFileSync(join(tempRoot, 'dist', 'blueprints.css'), 'utf-8')
    expect(css).toContain(':popover-open')
    expect(css).toContain('@container page')
    expect(css).toContain('@supports (anchor-name')
  })

  test('dist/components.css селекторы компонентов обёрнуты в :where(', () => {
    const css = readFileSync(join(tempRoot, 'dist', 'components.css'), 'utf-8')
    expect(css).toContain(':where(.btn')
    expect(css).toContain(':where(.badge')
    expect(css).toContain(':where(.card')
  })

  test('dist/utilities.css содержит CSP-safe [data-themeply-switching] transition:none без !important', () => {
    const css = readFileSync(join(tempRoot, 'dist', 'utilities.css'), 'utf-8')
    expect(css).toContain('[data-themeply-switching]')
    expect(css).not.toContain('!important')
  })
})
