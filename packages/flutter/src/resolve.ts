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
type Density = 'comfortable' | 'compact'
type Contrast = 'standard' | 'high'

export interface Atelier {
  colors: Record<Mode, Record<string, string>>
  row: Record<Density, number>
  focusWidth: Record<Contrast, number>
  weight: Record<Contrast, number>
  organizationWidth: number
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

async function loadBundle(path: string) {
  const resolver = JSON.parse(await readFile(path, 'utf8'))
  if (resolver.version !== '2025.10') throw new Error('Expected DTCG resolver 2025.10')
  const bundle: Record<string, Document> = { [basename(path)]: resolver }
  const dir = join(dirname(path), 'aifina-atelier')
  for (const entry of await readdir(dir, { withFileTypes: true })) {
    if (!entry.isFile() || !entry.name.endsWith('.json')) continue
    const source = await readFile(join(dir, entry.name), 'utf8')
    bundle['aifina-atelier/' + entry.name] = JSON.parse(source, adaptRoot)
  }
  return bundle
}

function palette(mode: Mode, raw: Record<string, string>) {
  for (const [key, expected] of Object.entries(axioma_protected_invariants[mode])) {
    if (!raw[key] || atelierGamutPair(raw[key]).srgb !== expected) {
      throw new Error(`Invalid protected ${mode} token ${key}, expected ${expected}`)
    }
  }
  const colors = enforceAtelierBrand(mode, raw)
  const yellow = enforceAtelierBrand(mode, { ...raw, 'ax.color.accent': raw['ax.color.yellow']! })
  colors['ax.color.yellow.text'] = yellow['ax.color.accent.text']!
  colors['ax.color.on.yellow'] = yellow['ax.color.on.accent']!
  const org = Object.keys(colors).filter(key => key.startsWith('ax.color.organization.'))
  const inks = new Set(org.map(key => atelierGamutPair(colors[key]!).srgb))
  if (org.length !== 12 || inks.size !== 12 ||
      [...inks].some(hex => contrastWCAG22Ratio(hex, colors['ax.color.canvas']!) < 3)) {
    throw new Error('Expected 12 distinct organization colors with at least 3:1 canvas contrast')
  }
  return colors
}

export async function resolveAtelier(path: string): Promise<Atelier> {
  const bundle = await loadBundle(path)
  function read(mode: Mode, density: Density, contrast: Contrast) {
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
    return { colors: palette(mode, colors), weight, row: px('row'), focus: px('focusWidth'), org: px('organization') }
  }
  // Both emitters factor the axes. Reject cross-axis overrides instead of
  // silently dropping a dark compact or high-contrast-only value.
  const colors = new Map<Mode, Record<string, string>>()
  const rows = new Map<Density, number>()
  const contrasts = new Map<Contrast, { focus: number; weight: number }>()
  let organizationWidth: number | undefined
  function record<K, V>(map: Map<K, V>, key: K, value: V) {
    if (map.has(key) && !isDeepStrictEqual(map.get(key), value)) throw new Error(`Conflicting Atelier axis ${key}`)
    map.set(key, value)
  }
  for (const mode of ['light', 'dark'] as const) {
    for (const density of ['comfortable', 'compact'] as const) {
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
  const standard = contrasts.get('standard')!
  const high = contrasts.get('high')!
  return {
    colors: { light: colors.get('light')!, dark: colors.get('dark')! },
    row: { comfortable: rows.get('comfortable')!, compact: rows.get('compact')! },
    focusWidth: { standard: standard.focus, high: high.focus },
    weight: { standard: standard.weight, high: high.weight },
    organizationWidth: organizationWidth!,
  }
}
