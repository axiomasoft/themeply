import { readFile } from 'node:fs/promises'
import { dirname, resolve } from 'node:path'
import { defineAxesTheme, resolveAxesTheme, serializeAxesCss } from '@themeply/core/compiler'
import {
  generateFlutter,
  resolveAtelier,
  type Atelier,
  type AtelierDensity,
  type ProtectedInvariants,
} from '@themeply/flutter'
import { tailwindBridge, tailwindLayerPreamble } from '@themeply/tailwind'
import { DEFAULT_THEME_CONFIG_PATH } from '../constants'
import type { BuildOptions } from './build'

function webTheme(theme: Atelier<AtelierDensity>, opts: BuildOptions, densities: readonly AtelierDensity[]) {
  const palette = (mode: 'light' | 'dark') => Object.fromEntries(
    Object.entries(theme.colors[mode]).map(([key, value]) => [key.slice('ax.color.'.length).replaceAll('.', '_'), value]),
  )
  const row = (n: number) => ({ space: { row: `${n}px` } })
  const contrast = (key: 'standard' | 'high') => ({
    fontWeight: { body: theme.weight[key] },
    space: { focusWidth: `${theme.focusWidth[key]}px` },
  })
  const light = palette('light')
  const defaultDensity = densities.includes('comfortable') ? 'comfortable' : densities[0]!
  const densityContexts = Object.fromEntries(
    densities.map(density => [density, row(theme.row[density])]),
  )
  const base = {
    color: light,
    fontWeight: contrast('standard').fontWeight,
    space: { ...row(theme.row[defaultDensity]).space, ...contrast('standard').space, organization: `${theme.organizationWidth}px` },
  }
  return resolveAxesTheme(defineAxesTheme({
    base, baseScheme: 'light',
    axes: {
      mode: {
        binding: { kind: 'attribute', attribute: opts.themeAttribute ?? 'data-theme' },
        default: 'light', schemes: { light: 'light', dark: 'dark' },
        contexts: { light: { color: light }, dark: { color: palette('dark') } },
      },
      density: {
        default: defaultDensity,
        contexts: densityContexts,
      },
      contrast: {
        default: 'standard',
        contexts: { standard: contrast('standard'), high: contrast('high') },
      },
    },
  }), { prefix: opts.prefix ?? 'ax' })
}

function parseDensities(raw?: readonly string[] | string): AtelierDensity[] {
  if (raw === undefined) return ['comfortable', 'compact']
  const list = Array.isArray(raw) ? raw : String(raw).split(',')
  const out: AtelierDensity[] = []
  for (const item of list) {
    const trimmed = String(item).trim() as AtelierDensity
    if (!trimmed) continue
    if (!['comfortable', 'compact', 'touch'].includes(trimmed)) {
      throw new Error(`Unknown --densities value "${trimmed}" (expected comfortable, compact, touch)`)
    }
    if (!out.includes(trimmed)) out.push(trimmed)
  }
  if (out.length === 0) throw new Error('--densities cannot be empty')
  return out
}

async function resolveProtectedInvariants(opts: BuildOptions): Promise<ProtectedInvariants | undefined> {
  if (opts.protectedInvariants !== undefined) return opts.protectedInvariants
  if (opts.protectedInvariantsFile === undefined) return undefined
  const raw = JSON.parse(await readFile(resolve(opts.cwd, opts.protectedInvariantsFile), 'utf8'))
  if (!raw || typeof raw !== 'object') throw new Error('Protected invariants JSON must be an object')
  return raw as ProtectedInvariants
}

export async function atelierOutputs(opts: BuildOptions, target: string) {
  const targets = new Set(target.split(',').map(t => t.trim()))
  for (const name of targets) {
    if (!['vue', 'tailwind', 'flutter'].includes(name)) throw new Error(`Unknown --target "${name}"`)
  }
  const config = opts.config === DEFAULT_THEME_CONFIG_PATH ? 'tokens/theme.resolver.json' : opts.config
  const densities = parseDensities(opts.densities)
  const protectedInvariants = await resolveProtectedInvariants(opts)
  const theme = await resolveAtelier(resolve(opts.cwd, config), {
    bundleDir: opts.bundleDir,
    densities,
    protectedInvariants,
    requireOrganizationColors: opts.requireOrganizationColors,
  })
  const out = resolve(opts.cwd, opts.out)
  const css = out.endsWith('.css') ? out : resolve(out, 'tokens.css')
  const dir = dirname(css)
  const files = new Map<string, string>()
  const tokensFileName = opts.tokensFileName ?? 'aifina_tokens.g.dart'
  if (targets.has('flutter')) {
    const generated = generateFlutter(theme, {
      classPrefix: opts.classPrefix,
      tokensFileName,
      invariantsFileName: opts.invariantsFileName,
      densities,
      protectedInvariants,
      includeOrganizationHelper: opts.requireOrganizationColors,
    })
    for (const [file, source] of Object.entries(generated)) files.set(resolve(dir, file), source)
  }
  let bridgePath: string | undefined
  if (targets.has('vue') || targets.has('tailwind')) {
    const web = webTheme(theme, opts, densities)
    files.set(css, (opts.tailwindLayers ? tailwindLayerPreamble() : '') + serializeAxesCss(web))
    if (targets.has('tailwind')) {
      bridgePath = opts.tailwind ? resolve(opts.cwd, opts.tailwind) : resolve(dir, 'tailwind.css')
      if (files.has(bridgePath)) throw new Error('Tailwind bridge would overwrite another target')
      files.set(bridgePath, tailwindBridge(web.base))
    }
  }
  const outPath = files.has(css) ? css : resolve(dir, tokensFileName)
  return { files, result: bridgePath ? { outPath, bridgePath } : { outPath } }
}
