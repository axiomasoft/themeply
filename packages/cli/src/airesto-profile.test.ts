import { spawnSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import { cpSync, existsSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs'
import { join, resolve } from 'node:path'
import postcss from 'postcss'
import { afterEach, beforeEach, expect, test } from 'vitest'

const root = resolve(import.meta.dirname, '../../..')
let cwd: string

beforeEach(() => {
  cwd = mkdtempSync(join(root, '.tmp-profile-'))
  cpSync(join(root, 'tokens/airesto'), join(cwd, 'tokens/airesto'), { recursive: true })
})
afterEach(() => rmSync(cwd, { force: true, recursive: true }))

function build(...args: string[]) {
  return spawnSync(process.execPath, [join(root, 'packages/cli/dist/cli.js'), 'build', ...args], {
    cwd, encoding: 'utf8',
  })
}

test('standalone CSS is deterministic and exposes the protected palette and row heights', () => {
  const hashes = ['first', 'second'].map(out => {
    const run = build('--profile', 'airesto', '--target', 'css', '--out', out)
    expect(run.status, run.stderr).toBe(0)
    expect(readdirSync(join(cwd, out))).toEqual(['airesto.css'])
    const bytes = readFileSync(join(cwd, out, 'airesto.css'))
    const declarations = new Map<string, string>()
    postcss.parse(bytes).walkRules(rule => {
      rule.walkDecls(decl => {
        declarations.set(rule.selector + ' ' + decl.prop, decl.value)
      })
    })
    for (const [selector, value] of Object.entries({
      '[data-density="comfortable"] --ax-spacing-row': '44px',
      '[data-density="compact"] --ax-spacing-row': '28px',
      '[data-density="touch"] --ax-spacing-row': '56px',
      ':root --ax-status-stop-list': '#AA0022',
      ':root --ax-status-allergen': '#772288',
      ':root --ax-status-pending-payment': '#884400',
      '[data-theme="dark"] --ax-status-stop-list': '#FF8899',
      '[data-theme="dark"] --ax-status-allergen': '#EEAAFF',
      '[data-theme="dark"] --ax-status-pending-payment': '#FFCC66',
    })) expect(declarations.get(selector), selector).toBe(value)
    return createHash('sha256').update(bytes).digest('hex')
  })
  expect(hashes[0]).toBe(hashes[1])
})

test('explicit resolver selects all densities and protects both Flutter palettes', () => {
  const run = build('--config', 'tokens/airesto/theme.resolver.json', '--target', 'vue,flutter')
  expect(run.status, run.stderr).toBe(0)
  const read = (file: string) => readFileSync(join(cwd, 'dist', file), 'utf8')
  expect(read('airesto.css')).toContain('--ax-status-pending-payment: #884400')
  expect(read('airesto_tokens.g.dart')).toContain('enum ArDensity { comfortable, compact, touch }')
  const locks = read('airesto_protected_invariants.g.dart')
  for (const key of ['stop_list', 'allergen', 'pending_payment']) {
    expect(locks.split(`'ax.color.status.${key}': ArGamutColor(`)).toHaveLength(3)
  }
})

test('a resolver override cannot change protected colors before export', () => {
  cpSync(join(cwd, 'tokens/airesto'), join(cwd, 'custom'), { recursive: true })
  const file = join(cwd, 'custom/atelier/dark.json')
  const doc = JSON.parse(readFileSync(file, 'utf8'))
  doc.ax.color.status.allergen.$value = { colorSpace: 'srgb', components: [1, 0, 0] }
  writeFileSync(file, JSON.stringify(doc))
  const run = build('--profile', 'airesto', '--config', 'custom/theme.resolver.json', '--target', 'css,flutter')
  expect(run.status).toBe(2)
  expect(run.stderr).toContain('Invalid protected dark token ax.color.status.allergen, expected #EEAAFF')
  expect(existsSync(join(cwd, 'dist'))).toBe(false)
})
