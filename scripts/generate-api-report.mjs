#!/usr/bin/env node
/**
 * Build declaration snapshots from packed @themeply/* tarballs (P2.4).
 * Traverses reachable local declaration dependencies via the TypeScript compiler API
 * so re-exported modules (unbundle: true, @themeply/nuxt module.mjs, etc.) have full
 * signatures snapshotted under etc/api/*.api.md.
 */
import { existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join, normalize, relative, resolve } from 'node:path'
import { spawnSync } from 'node:child_process'
import { fileURLToPath } from 'node:url'
import ts from 'typescript'
import { apiReportPackages } from './api-report-packages.mjs'
import { packConsumerTarballs, writePackManifest } from './pack-consumer-tarballs.mjs'

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const defaultBaselinesDir = join(root, 'etc', 'api')

/** @param {string} text */
export function normalizeDts(text) {
  return text
    .replace(/\r\n/g, '\n')
    .split('\n')
    .map((line) => line.trimEnd())
    .join('\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim()
}

/** @param {string} a @param {string} b */
function compareCodeUnit(a, b) {
  if (a < b) return -1
  if (a > b) return 1
  return 0
}

/**
 * @param {import('node:module').ImportAttributes['exports']} exportsField
 * @returns {{ subpath: string, types: string }[]}
 */
export function collectTypeEntrypoints(exportsField) {
  if (!exportsField || typeof exportsField === 'string') {
    return []
  }
  const out = []
  for (const [subpath, value] of Object.entries(exportsField)) {
    if (subpath.endsWith('.css')) continue
    if (typeof value !== 'object' || value === null || !value.types) continue
    out.push({ subpath, types: value.types })
  }
  out.sort((a, b) => compareCodeUnit(a.subpath, b.subpath))
  return out
}

function extractTarball(tarballPath, destDir) {
  mkdirSync(destDir, { recursive: true })
  const result = spawnSync('tar', ['-xzf', tarballPath, '-C', destDir], {
    encoding: 'utf8',
    stdio: ['ignore', 'pipe', 'pipe'],
  })
  if (result.status !== 0) {
    throw new Error(`tar extract failed for ${tarballPath}:\n${result.stderr}`)
  }
}

function packageRootFromExtract(extractDir) {
  const entries = readdirSync(extractDir, { withFileTypes: true }).filter((e) => e.isDirectory())
  if (entries.length === 1) return join(extractDir, entries[0].name)
  return extractDir
}

const DTS_CANDIDATE_EXTENSIONS = ['.d.ts', '.d.mts', '.d.cts']

/**
 * Resolve a relative declaration specifier (including .js/.mjs/.cjs -> .d.ts/.d.mts/.d.cts)
 * strictly inside `pkgDir`. Throws if a relative specifier cannot be resolved or escapes `pkgDir`.
 * @param {string} fromFile
 * @param {string} specifier
 * @param {string} pkgDir
 * @returns {string}
 */
function resolveLocalDts(fromFile, specifier, pkgDir) {
  const base = resolve(dirname(fromFile), specifier)
  const candidates = []

  if (/\.(d\.ts|d\.mts|d\.cts)$/i.test(base)) {
    candidates.push(base)
  } else if (/\.mjs$/i.test(base)) {
    candidates.push(base.replace(/\.mjs$/i, '.d.mts'), base.replace(/\.mjs$/i, '.d.ts'))
  } else if (/\.cjs$/i.test(base)) {
    candidates.push(base.replace(/\.cjs$/i, '.d.cts'), base.replace(/\.cjs$/i, '.d.ts'))
  } else if (/\.js$/i.test(base)) {
    candidates.push(base.replace(/\.js$/i, '.d.ts'), base.replace(/\.js$/i, '.d.mts'))
  } else {
    for (const ext of DTS_CANDIDATE_EXTENSIONS) candidates.push(`${base}${ext}`)
    for (const ext of DTS_CANDIDATE_EXTENSIONS) candidates.push(join(base, `index${ext}`))
  }

  for (const candidate of candidates) {
    if (!existsSync(candidate)) continue
    const rel = relative(pkgDir, candidate).replaceAll('\\', '/')
    if (rel.startsWith('..') || normalize(rel) === '..') {
      throw new Error(`api-report: declaration reference ${specifier} from ${fromFile} escapes package root`)
    }
    return candidate
  }

  throw new Error(
    `api-report: unresolved internal declaration reference "${specifier}" in ${relative(pkgDir, fromFile)}`,
  )
}

/**
 * Collect local relative specifiers from a declaration file using TypeScript AST + reference directives.
 * @param {string} filePath
 * @param {string} content
 * @returns {string[]}
 */
function extractLocalSpecifiers(filePath, content) {
  const info = ts.preProcessFile(content, true, true)
  const specifiers = new Set()

  for (const ref of info.referencedFiles) {
    if (ref.fileName.startsWith('.')) specifiers.add(ref.fileName)
  }
  for (const imp of info.importedFiles) {
    if (imp.fileName.startsWith('.')) specifiers.add(imp.fileName)
  }

  // Also inspect AST for `import('./...')` type nodes that preProcessFile may miss in edge forms.
  const sf = ts.createSourceFile(filePath, content, ts.ScriptTarget.Latest, false, ts.ScriptKind.TS)
  /** @param {ts.Node} node */
  function visit(node) {
    if (
      ts.isImportTypeNode(node) &&
      ts.isLiteralTypeNode(node.argument) &&
      ts.isStringLiteral(node.argument.literal)
    ) {
      const text = node.argument.literal.text
      if (text.startsWith('.')) specifiers.add(text)
    }
    ts.forEachChild(node, visit)
  }
  visit(sf)

  return [...specifiers].sort(compareCodeUnit)
}

/**
 * Traverse entry declaration file and all reachable local declaration dependencies.
 * @param {string} entryAbsPath
 * @param {string} pkgDir
 * @returns {{ path: string, content: string }[]}
 */
export function collectReachableDeclarations(entryAbsPath, pkgDir) {
  if (!existsSync(entryAbsPath)) {
    throw new Error(`api-report: missing declaration entry ${relative(pkgDir, entryAbsPath)}`)
  }
  const visited = new Set()
  const queue = [resolve(entryAbsPath)]
  /** @type {{ relPath: string, content: string }[]} */
  const files = []

  while (queue.length > 0) {
    const current = queue.shift()
    if (!current || visited.has(current)) continue
    visited.add(current)

    const raw = readFileSync(current, 'utf8')
    const relPath = relative(pkgDir, current).replaceAll('\\', '/')
    files.push({ relPath, content: normalizeDts(raw) })

    for (const spec of extractLocalSpecifiers(current, raw)) {
      const target = resolveLocalDts(current, spec, pkgDir)
      if (!visited.has(target)) queue.push(target)
    }
  }

  const entryRel = relative(pkgDir, entryAbsPath).replaceAll('\\', '/')
  files.sort((a, b) => {
    if (a.relPath === entryRel) return -1
    if (b.relPath === entryRel) return 1
    return compareCodeUnit(a.relPath, b.relPath)
  })
  return files
}

/**
 * @param {string} packageName
 * @param {{ subpath: string, relativeTypesPath: string, files: { relPath: string, content: string }[] }[]} sections
 */
export function renderApiReport(packageName, sections) {
  const lines = [
    `# ${packageName}`,
    '',
    '> Packed `.d.ts` snapshot for public export map entries. Update with `pnpm api-report:update`.',
    '',
  ]
  for (const section of sections) {
    lines.push(`## Export \`${section.subpath}\``, '')
    lines.push(`<!-- types: ${section.relativeTypesPath} -->`, '')
    for (const file of section.files) {
      lines.push(`### File \`${file.relPath}\``, '')
      lines.push('```dts')
      lines.push(file.content)
      lines.push('```', '')
    }
  }
  return `${lines.join('\n').trimEnd()}\n`
}

/**
 * @param {string} pkgDir
 * @param {string} packageName
 * @returns {string}
 */
export function buildPackageApiReport(pkgDir, packageName) {
  const manifest = JSON.parse(readFileSync(join(pkgDir, 'package.json'), 'utf8'))
  const entrypoints = collectTypeEntrypoints(manifest.exports)
  if (entrypoints.length === 0) {
    throw new Error(`api-report: ${packageName} has no typed export entries`)
  }
  const sections = entrypoints.map((entry) => {
    const rel = entry.types.startsWith('./') ? entry.types.slice(2) : entry.types
    const abs = resolve(pkgDir, rel)
    const files = collectReachableDeclarations(abs, pkgDir)
    return {
      subpath: entry.subpath,
      relativeTypesPath: entry.types,
      files,
    }
  })
  return renderApiReport(packageName, sections)
}

/**
 * @param {{ baselinesDir?: string, packDir?: string, write?: boolean }} [options]
 * @returns {Record<string, string>}
 */
export function generateApiReports(options = {}) {
  const baselinesDir = options.baselinesDir ?? defaultBaselinesDir
  const ownPackDir = options.packDir === undefined
  const packDir = options.packDir ?? mkdtempSync(join(tmpdir(), 'themeply-api-packs-'))
  const write = options.write ?? true

  try {
    mkdirSync(packDir, { recursive: true })
    const packed = packConsumerTarballs(packDir)
    writePackManifest(packDir, packed)
    const byName = new Map(packed.map((entry) => [entry.name, entry]))

    const reports = {}
    for (const spec of apiReportPackages) {
      const packEntry = byName.get(spec.name)
      if (!packEntry) {
        throw new Error(`api-report: no packed tarball for ${spec.name}`)
      }

      const extractDir = join(packDir, '_extract', spec.slug)
      rmSync(extractDir, { recursive: true, force: true })
      extractTarball(join(packDir, packEntry.tarball), extractDir)

      const pkgDir = packageRootFromExtract(extractDir)
      reports[spec.slug] = buildPackageApiReport(pkgDir, spec.name)
    }

    if (write) {
      mkdirSync(baselinesDir, { recursive: true })
      for (const spec of apiReportPackages) {
        const body = reports[spec.slug]
        writeFileSync(join(baselinesDir, `${spec.slug}.api.md`), body)
      }
    }

    return reports
  } finally {
    if (ownPackDir) {
      rmSync(packDir, { recursive: true, force: true })
    }
  }
}

function main() {
  const reports = generateApiReports({ write: true })
  console.log(`generate-api-report: ${Object.keys(reports).length} baselines → ${defaultBaselinesDir}`)
}

if (process.argv[1] && fileURLToPath(import.meta.url) === resolve(process.argv[1])) {
  main()
}
