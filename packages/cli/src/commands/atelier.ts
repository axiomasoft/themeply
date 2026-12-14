import { dirname, resolve } from 'node:path'
import { defineAxesTheme, resolveAxesTheme, serializeAxesCss } from '@themeply/core/compiler'
import { generateFlutter, resolveAtelier, type Atelier } from '@themeply/flutter'
import { tailwindBridge, tailwindLayerPreamble } from '@themeply/tailwind'
import { DEFAULT_THEME_CONFIG_PATH } from '../constants'
import type { BuildOptions } from './build'

function webTheme(theme: Atelier, opts: BuildOptions) {
  const palette = (mode: 'light' | 'dark') => Object.fromEntries(
    Object.entries(theme.colors[mode]).map(([key, value]) => [key.slice('ax.color.'.length).replaceAll('.', '_'), value]),
  )
  const row = (n: number) => ({ space: { row: `${n}px` } })
  const contrast = (key: 'standard' | 'high') => ({
    fontWeight: { body: theme.weight[key] },
    space: { focusWidth: `${theme.focusWidth[key]}px` },
  })
  const light = palette('light')
  const base = {
    color: light,
    fontWeight: contrast('standard').fontWeight,
    space: { ...row(theme.row.comfortable).space, ...contrast('standard').space, organization: `${theme.organizationWidth}px` },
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
        default: 'comfortable',
        contexts: { comfortable: row(theme.row.comfortable), compact: row(theme.row.compact) },
      },
      contrast: {
        default: 'standard',
        contexts: { standard: contrast('standard'), high: contrast('high') },
      },
    },
  }), { prefix: opts.prefix ?? 'ax' })
}

export async function atelierOutputs(opts: BuildOptions, target: string) {
  const targets = new Set(target.split(',').map(t => t.trim()))
  for (const name of targets) {
    if (!['vue', 'tailwind', 'flutter'].includes(name)) throw new Error(`Unknown --target "${name}"`)
  }
  const config = opts.config === DEFAULT_THEME_CONFIG_PATH ? 'tokens/theme.resolver.json' : opts.config
  const theme = await resolveAtelier(resolve(opts.cwd, config))
  const out = resolve(opts.cwd, opts.out)
  const css = out.endsWith('.css') ? out : resolve(out, 'tokens.css')
  const dir = dirname(css)
  const files = new Map<string, string>()
  if (targets.has('flutter')) {
    for (const [file, source] of Object.entries(generateFlutter(theme))) files.set(resolve(dir, file), source)
  }
  let bridgePath: string | undefined
  if (targets.has('vue') || targets.has('tailwind')) {
    const web = webTheme(theme, opts)
    files.set(css, (opts.tailwindLayers ? tailwindLayerPreamble() : '') + serializeAxesCss(web))
    if (targets.has('tailwind')) {
      bridgePath = opts.tailwind ? resolve(opts.cwd, opts.tailwind) : resolve(dir, 'tailwind.css')
      if (files.has(bridgePath)) throw new Error('Tailwind bridge would overwrite another target')
      files.set(bridgePath, tailwindBridge(web.base))
    }
  }
  const outPath = files.has(css) ? css : resolve(dir, 'aifina_tokens.g.dart')
  return { files, result: bridgePath ? { outPath, bridgePath } : { outPath } }
}
