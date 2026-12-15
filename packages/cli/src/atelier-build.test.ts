import { spawnSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import { cpSync, mkdtempSync, readFileSync, readdirSync, renameSync, rmSync, writeFileSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { afterEach, beforeEach, expect, test } from 'vitest'

const root = resolve(import.meta.dirname, '../../..')
const tokens = 'aifina_tokens.g.dart'
const protectedFile = 'aifina_protected_invariants.g.dart'
let cwd: string

beforeEach(() => {
  cwd = mkdtempSync(join(root, '.tmp-atelier-'))
  cpSync(join(root, 'tokens'), join(cwd, 'tokens'), { recursive: true })
})
afterEach(() => rmSync(cwd, { force: true, recursive: true }))

function build(target: string, ...args: string[]) {
  return spawnSync(process.execPath, [
    join(root, 'packages/cli/dist/cli.js'), 'build', '--target', target, ...args,
  ], { cwd, encoding: 'utf8' })
}

function read(file: string) {
  return readFileSync(join(cwd, 'dist', file), 'utf8')
}

test('the three targets share a palette and are byte stable', () => {
  function hashes() {
    const run = build('vue,tailwind,flutter')
    expect(run.status, run.stderr).toBe(0)
    return [tokens, protectedFile, 'tokens.css', 'tailwind.css'].map(file =>
      createHash('sha256').update(read(file)).digest('hex'))
  }
  const first = hashes()
  rmSync(join(cwd, 'dist'), { recursive: true })
  expect(hashes()).toEqual(first)
  const dart = read(tokens)
  const locks = read(protectedFile)
  expect(dart + locks).not.toMatch(/material|cupertino|naked_ui|dtcgRoot/i)
  for (const fragment of ['0xFFFAF8F4', '0xFF141211', '0xFF7A7A00', '0xFF1B1917',
    'fontWeight:', 'fontVariations:', 'InheritedModel<AfThemeAspect>']) expect(dart).toContain(fragment)
  expect(locks).toContain('ColorSpace.displayP3')
  expect(locks).toContain('ColorSpace.sRGB')
  expect(locks.match(/'ax\.color\.[^']+':/g)).toHaveLength(12)
  expect(locks).toMatch(/'ax.color.accounting.red_storno': AfGamutColor\(\s+Color\(0xFFD40C1A\)/)
  expect(locks).toMatch(/'ax.color.accounting.red_storno.fg': AfGamutColor\(\s+Color\(0xFFFF9892\)/)
  const css = read('tokens.css')
  expect(css).toContain('--ax-color-yellow-text: #7A7A00')
  expect(css).toMatch(/\[data-theme="dark"\][^}]+--ax-color-accounting-red-storno-fg: #FF9892/)
  expect(css).toMatch(/\[data-density="compact"\][^}]+--ax-spacing-row: 28px/)
  expect(css).toMatch(/\[data-contrast="high"\][^}]+--ax-font-weight-body: 600/)
  expect(read('tailwind.css')).toContain('--color-accent: var(--ax-color-accent)')
})

test('Flutter-only builds consume changed DTCG inputs and omit web outputs', () => {
  const path = join(cwd, 'tokens/aifina-atelier/compact.json')
  writeFileSync(path, readFileSync(path, 'utf8').replace('28', '32'))
  const run = build('flutter', '--out', 'generated')
  expect(run.status, run.stderr).toBe(0)
  expect(readdirSync(join(cwd, 'generated')).sort()).toEqual([protectedFile, tokens])
  expect(readFileSync(join(cwd, 'generated', tokens), 'utf8')).toContain('32.0 : 44.0')
})

test('CLI flags parameterize bundleDir, prefix, filenames, densities and protected invariants', () => {
  renameSync(join(cwd, 'tokens/aifina-atelier'), join(cwd, 'tokens/pos-atelier'))
  writeFileSync(
    join(cwd, 'tokens/pos-atelier/touch.json'),
    JSON.stringify({ ax: { space: { row: { $type: 'dimension', $value: { value: 56, unit: 'px' } } } } }),
  )
  for (const [mode, hex] of [['light', '#B71C1C'], ['dark', '#FF8A80']] as const) {
    const p = join(cwd, `tokens/pos-atelier/${mode}.json`)
    const doc = JSON.parse(readFileSync(p, 'utf8'))
    doc.ax.color.kitchen = {
      overdue: { $value: { colorSpace: 'srgb', components: mode === 'light' ? [0.717647, 0.109804, 0.109804] : [1, 0.541176, 0.501961], hex } },
    }
    writeFileSync(p, JSON.stringify(doc))
  }
  const resolverPath = join(cwd, 'tokens/theme.resolver.json')
  const resolver = JSON.parse(readFileSync(resolverPath, 'utf8').replaceAll('aifina-atelier', 'pos-atelier'))
  resolver.modifiers.density.contexts.touch = [{ $ref: './pos-atelier/touch.json' }]
  writeFileSync(resolverPath, JSON.stringify(resolver))
  const invFile = join(cwd, 'tokens/protected.json')
  writeFileSync(invFile, JSON.stringify({
    light: { 'ax.color.kitchen.overdue': '#B71C1C' },
    dark: { 'ax.color.kitchen.overdue': '#FF8A80' },
  }))

  const run = build(
    'vue,flutter',
    '--out', 'pos-dist',
    '--bundle-dir', 'pos-atelier',
    '--class-prefix', 'Ar',
    '--tokens-file', 'pos_tokens.g.dart',
    '--invariants-file', 'pos_invariants.g.dart',
    '--densities', 'comfortable,compact,touch',
    '--protected-invariants', 'tokens/protected.json',
  )
  expect(run.status, run.stderr).toBe(0)
  expect(readdirSync(join(cwd, 'pos-dist')).sort()).toEqual([
    'pos_invariants.g.dart',
    'pos_tokens.g.dart',
    'tokens.css',
  ])
  const dart = readFileSync(join(cwd, 'pos-dist/pos_tokens.g.dart'), 'utf8')
  const inv = readFileSync(join(cwd, 'pos-dist/pos_invariants.g.dart'), 'utf8')
  const css = readFileSync(join(cwd, 'pos-dist/tokens.css'), 'utf8')
  expect(dart).toContain('enum ArDensity { comfortable, compact, touch }')
  expect(dart).toContain('ArDensity.touch => 56.0')
  expect(inv).toContain('abstract final class ArProtectedInvariants')
  expect(inv).toContain("'ax.color.kitchen.overdue': ArGamutColor(")
  expect(css).toMatch(/\[data-density="touch"\][^}]+--ax-spacing-row: 56px/)
})

test('bad targets or modified protected tokens fail before writing', () => {
  const invalid = build('vue,fluter')
  expect(invalid.status).toBe(2)
  expect(invalid.stderr).toContain('Unknown --target "fluter"')
  const path = join(cwd, 'tokens/aifina-atelier/dark.json')
  const doc = JSON.parse(readFileSync(path, 'utf8'))
  doc.ax.color.accounting.red_storno.$root.$value = { colorSpace: 'srgb', components: [1, 1, 0] }
  writeFileSync(path, JSON.stringify(doc))
  const run = build('vue,tailwind,flutter')
  expect(run.status).toBe(2)
  expect(run.stderr).toContain('Invalid protected dark token ax.color.accounting.red_storno, expected #D40C1A')
  expect(readdirSync(cwd)).toEqual(['tokens'])
})
