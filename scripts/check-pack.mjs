#!/usr/bin/env node
/**
 * Full-package publishability and tarball integrity gate:
 * - runs publint across all publishable packages
 * - runs attw across ALL non-CSS export entrypoints (including subpaths)
 * - packs tarballs to a temporary directory and verifies .css export files exist,
 *   zero workspace:/catalog: specifiers leak, and @themeply/css excludes internal dist/theme/
 */
import { mkdtempSync, readFileSync, readdirSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join, resolve } from 'node:path'
import { spawnSync } from 'node:child_process'
import { fileURLToPath } from 'node:url'
import { packConsumerTarballs } from './pack-consumer-tarballs.mjs'

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const packagesDir = join(root, 'packages')

function runOrThrow(command, args, cwd, label) {
  const res = spawnSync(command, args, { cwd, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] })
  if (res.status !== 0) {
    throw new Error(`${label} failed:\n${res.stdout}\n${res.stderr}`)
  }
  return res.stdout
}

function nonCssEntrypoints(exportsField) {
  if (!exportsField || typeof exportsField === 'string') return ['.']
  const keys = Object.keys(exportsField).filter((k) => !k.endsWith('.css'))
  return keys.length > 0 ? keys : ['.']
}

function cssExportTargets(exportsField) {
  if (!exportsField || typeof exportsField !== 'object') return []
  const targets = []
  for (const [subpath, target] of Object.entries(exportsField)) {
    if (subpath.endsWith('.css') && typeof target === 'string') {
      targets.push(target.replace(/^\.\//, ''))
    }
  }
  return targets
}

function assertNoWorkspaceOrCatalogSpec(pkgJson, pkgName) {
  for (const field of ['dependencies', 'peerDependencies', 'optionalDependencies']) {
    const map = pkgJson[field]
    if (!map || typeof map !== 'object') continue
    for (const [dep, spec] of Object.entries(map)) {
      if (typeof spec === 'string' && (spec.startsWith('workspace:') || spec.startsWith('catalog:'))) {
        throw new Error(`${pkgName}: packed ${field}.${dep} leaked unresolved specifier "${spec}"`)
      }
    }
  }
}

const packageDirs = readdirSync(packagesDir, { withFileTypes: true })
  .filter((d) => d.isDirectory())
  .map((d) => join(packagesDir, d.name))
  .sort()

for (const pkgDir of packageDirs) {
  const manifest = JSON.parse(readFileSync(join(pkgDir, 'package.json'), 'utf8'))
  if (manifest.private) continue

  const name = manifest.name
  runOrThrow('pnpm', ['exec', 'publint'], pkgDir, `publint (${name})`)

  const entrypoints = nonCssEntrypoints(manifest.exports)
  runOrThrow(
    'pnpm',
    ['exec', 'attw', '--pack', '--profile', 'esm-only', '--entrypoints', ...entrypoints],
    pkgDir,
    `attw (${name} [${entrypoints.join(', ')}])`,
  )
  console.log(`check-pack: publint + attw ok for ${name} (${entrypoints.join(', ')})`)
}

const packTmpDir = mkdtempSync(join(tmpdir(), 'themeply-check-pack-'))
try {
  const packed = packConsumerTarballs(packTmpDir)
  for (const entry of packed) {
    const tgzPath = join(packTmpDir, entry.tarball)
    const filesRaw = runOrThrow('tar', ['-tzf', tgzPath], root, `tar list (${entry.name})`)
    const fileSet = new Set(filesRaw.split('\n').map((line) => line.trim()).filter(Boolean))

    const packedPkgRaw = runOrThrow(
      'tar',
      ['-xOf', tgzPath, 'package/package.json'],
      root,
      `tar manifest (${entry.name})`,
    )
    const packedPkg = JSON.parse(packedPkgRaw)
    assertNoWorkspaceOrCatalogSpec(packedPkg, entry.name)

    for (const target of cssExportTargets(packedPkg.exports)) {
      const archiveEntry = `package/${target}`
      if (!fileSet.has(archiveEntry)) {
        throw new Error(`${entry.name}: packed tarball missing CSS export target "${archiveEntry}"`)
      }
    }

    if (entry.name === '@themeply/css') {
      const leakedTheme = [...fileSet].filter((f) => f.startsWith('package/dist/theme/'))
      if (leakedTheme.length > 0) {
        throw new Error(`@themeply/css: tarball must exclude internal dist/theme/ (${leakedTheme.join(', ')})`)
      }
    }
  }
  console.log(`check-pack: ok (${packed.length} tarballs verified)`)
} finally {
  rmSync(packTmpDir, { recursive: true, force: true })
}
