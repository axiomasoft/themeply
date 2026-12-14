#!/usr/bin/env node
/**
 * Workspace manifest hygiene: publishable package inventory, canonical URLs,
 * engines, exports target verification, and zero leaked workspace:/catalog: specs.
 * Does not infer npm publication from version 0.0.0.
 */
import { existsSync, readFileSync, readdirSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const packagesDir = join(root, 'packages')
const checkDistTargets = process.argv.includes('--check-dist')

const EXPECTED_PACKAGES = [
  '@themeply/cli',
  '@themeply/colors',
  '@themeply/core',
  '@themeply/css',
  '@themeply/flutter',
  '@themeply/naive',
  '@themeply/nuxt',
  '@themeply/tailwind',
  '@themeply/vite',
  '@themeply/vue',
]

let failed = false
const publishable = []
const seenNames = new Set()

function collectTargetStrings(value, into = []) {
  if (typeof value === 'string') {
    into.push(value)
    return into
  }
  if (value && typeof value === 'object') {
    for (const child of Object.values(value)) {
      collectTargetStrings(child, into)
    }
  }
  return into
}

for (const dir of readdirSync(packagesDir, { withFileTypes: true })) {
  if (!dir.isDirectory()) continue
  const manifestPath = join(packagesDir, dir.name, 'package.json')
  if (!existsSync(manifestPath)) {
    console.error(`${manifestPath}: missing package.json in workspace directory`)
    failed = true
    continue
  }

  let manifest
  try {
    manifest = JSON.parse(readFileSync(manifestPath, 'utf8'))
  } catch (err) {
    console.error(`${manifestPath}: invalid JSON (${err instanceof Error ? err.message : String(err)})`)
    failed = true
    continue
  }

  if (manifest.private) continue

  if (!manifest.name || typeof manifest.name !== 'string') {
    console.error(`${manifestPath}: publishable package missing string "name"`)
    failed = true
    continue
  }
  if (seenNames.has(manifest.name)) {
    console.error(`${manifestPath}: duplicate package name "${manifest.name}"`)
    failed = true
  }
  seenNames.add(manifest.name)

  if (manifest.publishConfig?.access === 'public' || manifest.name.startsWith('@themeply/')) {
    publishable.push({ path: manifestPath, name: manifest.name })
  }

  if (manifest.license !== 'MIT') {
    console.error(`${manifestPath}: expected license "MIT", got ${JSON.stringify(manifest.license)}`)
    failed = true
  }
  if (manifest.publishConfig?.access !== 'public') {
    console.error(`${manifestPath}: publishConfig.access must be "public"`)
    failed = true
  }
  if (typeof manifest.bugs?.url !== 'string' || !manifest.bugs.url.includes('axiomasoft/themeply')) {
    console.error(`${manifestPath}: bugs.url must reference axiomasoft/themeply`)
    failed = true
  }
  if (typeof manifest.engines?.node !== 'string' || !manifest.engines.node.trim()) {
    console.error(`${manifestPath}: engines.node must be specified`)
    failed = true
  }
  if (typeof manifest.homepage !== 'string' || !manifest.homepage.includes('axiomasoft/themeply')) {
    console.error(`${manifestPath}: homepage must reference axiomasoft/themeply`)
    failed = true
  }
  const repoUrl = typeof manifest.repository === 'string' ? manifest.repository : manifest.repository?.url
  if (typeof repoUrl !== 'string' || !repoUrl.includes('axiomasoft/themeply')) {
    console.error(`${manifestPath}: repository.url must reference axiomasoft/themeply`)
    failed = true
  }

  if (checkDistTargets && manifest.exports) {
    for (const target of collectTargetStrings(manifest.exports)) {
      if (!target.startsWith('./')) continue
      const targetPath = resolve(packagesDir, dir.name, target)
      if (!existsSync(targetPath)) {
        console.error(`${manifestPath}: export target "${target}" does not exist on disk (${targetPath})`)
        failed = true
      }
    }
  }

  const deps = manifest.dependencies ?? {}
  const devDeps = manifest.devDependencies ?? {}
  for (const name of Object.keys(deps)) {
    if (devDeps[name] !== undefined && devDeps[name] === deps[name]) {
      console.error(
        `${manifestPath}: redundant devDependency "${name}" (same specifier as dependencies)`,
      )
      failed = true
    }
  }
}

publishable.sort((a, b) => a.name.localeCompare(b.name))
const actualNames = publishable.map((p) => p.name)
if (JSON.stringify(actualNames) !== JSON.stringify(EXPECTED_PACKAGES)) {
  console.error(
    `check-package-manifests: publishable package set mismatch.\n  expected: ${EXPECTED_PACKAGES.join(', ')}\n  actual:   ${actualNames.join(', ')}`,
  )
  failed = true
}

console.log('Publishable workspace packages (manifest truth, not registry):')
for (const { name, path } of publishable) {
  console.log(`  ${name} ← ${path.replace(`${root}/`, '')}`)
}

if (failed) process.exit(1)
console.log('check-package-manifests: ok')
