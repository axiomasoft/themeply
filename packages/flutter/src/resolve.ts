import { readFile, readdir } from 'node:fs/promises'
import { basename, dirname, join } from 'node:path'
import { isDeepStrictEqual } from 'node:util'
import { formatColor, fromDTCG } from '@themeply/core/dtcg'
import { resolveTheme } from '@themeply/core/compiler'
import {
  atelierGamutPair,
  axioma_protected_invariants,
  contrastWCAG22Ratio,
  enforceAtelierBrand,
} from '@themeply/colors'

type Document = Record<string, unknown>
type Mode = keyof typeof axioma_protected_invariants
export type AtelierDensity = 'comfortable' | 'compact' | 'touch'
type Contrast = 'standard' | 'high'

export interface ProtectedInvariants {
  light?: Readonly<Record<string, string>> | undefined
  dark?: Readonly<Record<string, string>> | undefined
}

export interface ResolveAtelierOptions<D extends AtelierDensity = AtelierDensity> {
  bundleDir?: string | undefined
  densities?: readonly D[] | undefined
  protectedInvariants?: ProtectedInvariants | undefined
  requireOrganizationColors?: boolean | undefined
}

export interface Atelier<D extends AtelierDensity = 'comfortable' | 'compact'> {
  colors: Record<Mode, Record<string, string>>
  row: Record<D, number>
  focusWidth: Record<Contrast, number>
  weight: Record<Contrast, number>
  organizationWidth: number
}

const VALID_DENSITIES: readonly AtelierDensity[] = ['comfortable', 'compact', 'touch']

export function mergeProtectedInvariants(
  mode: Mode,
  custom?: ProtectedInvariants,
): Record<string, string> {
  const base = axioma_protected_invariants[mode] as Record<string, string>
  const overrides = custom?.[mode]
  if (!overrides) return { ...base }
  const merged: Record<string, string> = { ...base }
  for (const [key, value] of Object.entries(overrides)) {
    if (!/^ax\.color\.[a-zA-Z0-9._]+$/.test(key)) {
      throw new Error(`Invalid protected color key ${key}`)
    }
    const normalizedHex = atelierGamutPair(value).srgb
    if (Object.hasOwn(base, key) && base[key] !== normalizedHex) {
      throw new Error(
        `Cannot weaken Axioma protected ${mode} invariant ${key} (${base[key]} != ${normalizedHex})`,
      )
    }
    merged[key] = normalizedHex
  }
  return merged
}

function collectBundleDirs(node: unknown, dirs: Set<string>): void {
  if (Array.isArray(node)) {
    for (const item of node) collectBundleDirs(item, dirs)
    return
  }
  if (!node || typeof node !== 'object') return
  const obj = node as Record<string, unknown>
  if (typeof obj.$ref === 'string' && !obj.$ref.startsWith('#')) {
    const clean = obj.$ref.replace(/^\.\//, '')
    const slash = clean.indexOf('/')
    if (slash > 0) dirs.add(clean.slice(0, slash))
  }
  for (const value of Object.values(obj)) {
    collectBundleDirs(value, dirs)
  }
}

// Core v1 skips $root. Give it a reserved child name during import only.
// Keep the group's canonical path (without a synthetic suffix) in every target.
function adaptRoot(key: string, value: unknown): unknown {
  if (value && typeof value === 'object') {
    const node = value as Document
    if (key === '$value' && node.colorSpace === 'oklch' && node.hex !== undefined) {
      const css = formatColor(value as Parameters<typeof formatColor>[0])
      if (atelierGamutPair(css).srgb !== node.hex) throw new Error(`Invalid color fallback ${node.hex}`)
    }
    if (Object.hasOwn(node, 'dtcgRoot')) throw new Error('Reserved Atelier segment dtcgRoot')
    if (Object.hasOwn(node, '$root')) {
      const { $root, ...group } = node
      return { ...group, dtcgRoot: $root }
    }
  }
  return value
}

async function loadBundle(path: string, bundleDir?: string) {
  const resolver = JSON.parse(await readFile(path, 'utf8'))
  if (resolver.version !== '2025.10') throw new Error('Expected DTCG resolver 2025.10')
  const bundle: Record<string, Document> = { [basename(path)]: resolver }
  const dirs = new Set<string>()
  if (bundleDir) {
    dirs.add(bundleDir.replace(/^\.\//, '').replace(/\/+$/, ''))
  } else {
    collectBundleDirs(resolver, dirs)
  }
  if (dirs.size === 0) dirs.add('aifina-atelier')
  const rootDir = dirname(path)
  for (const sub of dirs) {
    const dir = join(rootDir, sub)
    for (const entry of await readdir(dir, { withFileTypes: true })) {
      if (!entry.isFile() || !entry.name.endsWith('.json')) continue
      const source = await readFile(join(dir, entry.name), 'utf8')
      bundle[`${sub}/${entry.name}`] = JSON.parse(source, adaptRoot)
    }
  }
  return bundle
}

function palette(
  mode: Mode,
  raw: Record<string, string>,
  protectedInvariants: Record<string, string>,
  requireOrganizationColors: boolean,
) {
  for (const [key, expected] of Object.entries(protectedInvariants)) {
    if (!raw[key] || atelierGamutPair(raw[key]).srgb !== expected) {
      throw new Error(`Invalid protected ${mode} token ${key}, expected ${expected}`)
    }
  }
  const enforced = enforceAtelierBrand(mode, raw)
  const colors: Record<string, string> = { ...enforced, ...protectedInvariants }
  if (raw['ax.color.yellow'] !== undefined) {
    const yellow = enforceAtelierBrand(mode, { ...raw, 'ax.color.accent': raw['ax.color.yellow'] })
    colors['ax.color.yellow.text'] = yellow['ax.color.accent.text']!
    colors['ax.color.on.yellow'] = yellow['ax.color.on.accent']!
  }
  const org = Object.keys(colors).filter(key => key.startsWith('ax.color.organization.'))
  if (org.length > 0 || requireOrganizationColors) {
    const inks = new Set(org.map(key => atelierGamutPair(colors[key]!).srgb))
    if (org.length !== 12 || inks.size !== 12 ||
        [...inks].some(hex => contrastWCAG22Ratio(hex, colors['ax.color.canvas']!) < 3)) {
      throw new Error('Expected 12 distinct organization colors with at least 3:1 canvas contrast')
    }
  }
  return colors
}

export async function resolveAtelier<D extends AtelierDensity = 'comfortable' | 'compact'>(
  path: string,
  options?: ResolveAtelierOptions<D>,
): Promise<Atelier<D>> {
  const densities = (options?.densities ?? ['comfortable', 'compact']) as readonly D[]
  if (densities.length === 0) throw new Error('At least one density axis value is required')
  for (const d of densities) {
    if (!VALID_DENSITIES.includes(d)) throw new Error(`Unknown Atelier density "${d}"`)
  }
  const requireOrg = options?.requireOrganizationColors ?? true
  const protectedByMode: Record<Mode, Record<string, string>> = {
    light: mergeProtectedInvariants('light', options?.protectedInvariants),
    dark: mergeProtectedInvariants('dark', options?.protectedInvariants),
  }
  const bundle = await loadBundle(path, options?.bundleDir)
  function read(mode: Mode, density: AtelierDensity, contrast: Contrast) {
    const { definition, warnings } = fromDTCG(bundle, { inputs: { mode, density, contrast }, onEmpty: 'error' })
    if (warnings.length) throw new Error(warnings.join('\n'))
    const colors: Record<string, string> = {}
    const metrics: Record<string, string> = {}
    for (const token of resolveTheme(definition).tokens) {
      const key = token.path.join('.').replace(/\.dtcgRoot$/, '')
      if (/^ax\.color\.[a-zA-Z0-9._]+$/.test(key) && token.type === 'color') {
        colors[key] = token.value
      } else metrics[key] = token.value
    }
    function px(key: string) {
      const value = metrics['ax.space.' + key] ?? ''
      if (!/^[1-9]\d*px$/.test(value)) throw new Error('Invalid dimension ' + key)
      return parseInt(value, 10)
    }
    const weight = Number(metrics['ax.fontWeight.body'])
    if (![100, 200, 300, 400, 500, 600, 700, 800, 900].includes(weight)) throw new Error('Invalid body weight')
    const org = metrics['ax.space.organization'] === undefined && !requireOrg ? 0 : px('organization')
    return {
      colors: palette(mode, colors, protectedByMode[mode], requireOrg),
      weight,
      row: px('row'),
      focus: px('focusWidth'),
      org,
    }
  }
  // Both emitters factor the axes. Reject cross-axis overrides instead of
  // silently dropping a dark compact or high-contrast-only value.
  const colors = new Map<Mode, Record<string, string>>()
  const rows = new Map<D, number>()
  const contrasts = new Map<Contrast, { focus: number; weight: number }>()
  let organizationWidth: number | undefined
  function record<K, V>(map: Map<K, V>, key: K, value: V) {
    if (map.has(key) && !isDeepStrictEqual(map.get(key), value)) throw new Error(`Conflicting Atelier axis ${key}`)
    map.set(key, value)
  }
  for (const mode of ['light', 'dark'] as const) {
    for (const density of densities) {
      for (const contrast of ['standard', 'high'] as const) {
        const data = read(mode, density, contrast)
        record(colors, mode, data.colors)
        record(rows, density, data.row)
        record(contrasts, contrast, { focus: data.focus, weight: data.weight })
        organizationWidth ??= data.org
        if (organizationWidth !== data.org) throw new Error('Conflicting organization width')
      }
    }
  }
  const row = {} as Record<D, number>
  for (const density of densities) {
    row[density] = rows.get(density)!
  }
  const standard = contrasts.get('standard')!
  const high = contrasts.get('high')!
  return {
    colors: { light: colors.get('light')!, dark: colors.get('dark')! },
    row,
    focusWidth: { standard: standard.focus, high: high.focus },
    weight: { standard: standard.weight, high: high.weight },
    organizationWidth: organizationWidth!,
  }
}
