import assert from 'node:assert/strict'
import { cpSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { spawnSync } from 'node:child_process'
import { join } from 'node:path'
import test from 'node:test'
import { fileURLToPath } from 'node:url'
import { apiReportPackages } from './api-report-packages.mjs'
import { buildPackageApiReport } from './generate-api-report.mjs'

const root = join(fileURLToPath(import.meta.url), '..', '..')
const trackedBaselinesDir = join(root, 'etc', 'api')

test('api-report gate fails when a baseline copy is tampered without mutating tracked files', () => {
  const tmp = mkdtempSync(join(tmpdir(), 'themeply-api-self-'))
  try {
    const baselinesCopy = join(tmp, 'api')
    cpSync(trackedBaselinesDir, baselinesCopy, { recursive: true })
    const spec = apiReportPackages[0]
    const copyPath = join(baselinesCopy, `${spec.slug}.api.md`)
    writeFileSync(copyPath, `${readFileSync(copyPath, 'utf8')}\n<!-- tamper -->\n`)

    const result = spawnSync(
      process.execPath,
      [join(root, 'scripts/check-api-report.mjs'), '--baselines-dir', baselinesCopy],
      { cwd: root, encoding: 'utf8' },
    )
    assert.notEqual(result.status, 0, 'expected gate failure after tamper')
    assert.match(result.stderr ?? result.stdout, /check-api-report/)
  } finally {
    rmSync(tmp, { recursive: true, force: true })
  }
})

test('transitive declaration traversal catches nested ThemeDefinition and ModuleOptions edits', () => {
  const tmp = mkdtempSync(join(tmpdir(), 'themeply-api-nested-'))
  try {
    const corePkg = join(tmp, 'core')
    mkdirSync(join(corePkg, 'dist', 'public'), { recursive: true })
    writeFileSync(
      join(corePkg, 'package.json'),
      JSON.stringify({
        name: '@themeply/core',
        exports: {
          '.': { types: './dist/index.d.ts', import: './dist/index.js' },
        },
      }),
    )
    writeFileSync(join(corePkg, 'dist', 'index.d.ts'), `export type { ThemeDefinition } from './types.js';\n`)
    writeFileSync(
      join(corePkg, 'dist', 'types.d.ts'),
      `export interface ThemeDefinition { readonly sys: unknown; }\n`,
    )
    const coreBefore = buildPackageApiReport(corePkg, '@themeply/core')
    writeFileSync(
      join(corePkg, 'dist', 'types.d.ts'),
      `export interface ThemeDefinition { readonly sys: unknown; readonly extraFlag?: boolean; }\n`,
    )
    const coreAfter = buildPackageApiReport(corePkg, '@themeply/core')
    assert.notEqual(coreAfter, coreBefore, 'nested ThemeDefinition change must alter API report')

    const nuxtPkg = join(tmp, 'nuxt')
    mkdirSync(join(nuxtPkg, 'dist'), { recursive: true })
    writeFileSync(
      join(nuxtPkg, 'package.json'),
      JSON.stringify({
        name: '@themeply/nuxt',
        exports: {
          '.': { types: './dist/types.d.mts', import: './dist/module.mjs' },
        },
      }),
    )
    writeFileSync(join(nuxtPkg, 'dist', 'types.d.mts'), `export { default } from './module.mjs';\nexport type { ModuleOptions } from './module.mjs';\n`)
    writeFileSync(
      join(nuxtPkg, 'dist', 'module.d.mts'),
      `export interface ModuleOptions { attribute?: string; }\nexport default function mod(): void;\n`,
    )
    const nuxtBefore = buildPackageApiReport(nuxtPkg, '@themeply/nuxt')
    writeFileSync(
      join(nuxtPkg, 'dist', 'module.d.mts'),
      `export interface ModuleOptions { attribute?: string; themeAttribute?: string; }\nexport default function mod(): void;\n`,
    )
    const nuxtAfter = buildPackageApiReport(nuxtPkg, '@themeply/nuxt')
    assert.notEqual(nuxtAfter, nuxtBefore, 'nested ModuleOptions change must alter API report')
  } finally {
    rmSync(tmp, { recursive: true, force: true })
  }
})
