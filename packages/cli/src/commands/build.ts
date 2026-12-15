import { mkdir, rename, unlink, writeFile } from 'node:fs/promises'
import { dirname, relative, resolve } from 'node:path'
import { defineCommand } from 'citty'
import { consola } from 'consola'
import { compileTheme } from '@themeply/core/compiler'
import type { AliasesOption } from '@themeply/core/compiler'
import { tailwindBridge, tailwindLayerPreamble } from '@themeply/tailwind'
import {
  EXIT_CLI_ERROR,
  KNOWN_ALIASES,
  parseRefLayerFlag,
} from '../cli-flags'
import type { AtelierDensity, ProtectedInvariants } from '@themeply/flutter'
import { DEFAULT_THEME_CONFIG_PATH } from '../constants'
import { loadThemeConfig } from '../load-theme'

export interface BuildOptions {
  cwd: string
  config: string
  out: string
  profile?: string | undefined
  target?: string | undefined
  tailwind?: string | undefined
  refLayer?: 'referenced' | 'all' | 'inline' | undefined
  aliases?: string | undefined
  prefix?: string | undefined
  themeAttribute?: string | undefined
  tailwindLayers?: boolean | undefined
  bundleDir?: string | undefined
  classPrefix?: string | undefined
  tokensFileName?: string | undefined
  invariantsFileName?: string | undefined
  densities?: readonly AtelierDensity[] | string | undefined
  protectedInvariants?: ProtectedInvariants | undefined
  protectedInvariantsFile?: string | undefined
  requireOrganizationColors?: boolean | undefined
}

export interface BuildResult {
  outPath: string
  bridgePath?: string
}

async function atomicWriteFile(filePath: string, content: string): Promise<void> {
  await mkdir(dirname(filePath), { recursive: true })
  const tmp = `${filePath}.${process.pid}.${Math.random().toString(36).slice(2)}.tmp`
  try {
    await writeFile(tmp, content, 'utf8')
    await rename(tmp, filePath)
  } catch (error) {
    try {
      await unlink(tmp)
    } catch {
      // Ignore cleanup errors when throwing original failure.
    }
    throw error
  }
}

/**
 * Compiles `opts.config` through `compileTheme` and atomically writes `opts.out`
 * (and optional Tailwind bridge at `opts.tailwind`) only after all outputs succeed in memory.
 */
export async function runBuild(opts: BuildOptions): Promise<BuildResult> {
  if (opts.aliases !== undefined && !KNOWN_ALIASES.includes(opts.aliases as (typeof KNOWN_ALIASES)[number])) {
    throw new Error(`Unknown --aliases rule "${opts.aliases}" (expected one of: ${KNOWN_ALIASES.join(', ')})`)
  }
  parseRefLayerFlag(opts.refLayer)

  if (opts.profile !== undefined && opts.target === undefined) {
    throw new Error('--profile requires an Atelier --target')
  }
  if (opts.target !== undefined) {
    const { atelierOutputs } = await import('./atelier')
    const { files, result } = await atelierOutputs(opts, opts.target)
    for (const [path, content] of files) {
      await atomicWriteFile(path, content)
      consola.success(`themeply build → ${relative(opts.cwd, path)}`)
    }
    return result
  }

  const theme = await loadThemeConfig(resolve(opts.cwd, opts.config))
  const compiled = compileTheme(theme, {
    resolve: {
      refLayer: opts.refLayer ?? 'referenced',
      aliases: opts.aliases as AliasesOption | undefined,
      prefix: opts.prefix,
    },
    serialize: {
      themeAttribute: opts.themeAttribute,
    },
  })

  const tokensCss = opts.tailwindLayers ? tailwindLayerPreamble() + compiled.css : compiled.css
  const bridgeCss = opts.tailwind ? tailwindBridge(compiled.resolved) : undefined

  const outPath = resolve(opts.cwd, opts.out)
  await atomicWriteFile(outPath, tokensCss)
  consola.success(`themeply build → ${relative(opts.cwd, outPath)}`)

  let bridgePath: string | undefined
  if (opts.tailwind && bridgeCss !== undefined) {
    bridgePath = resolve(opts.cwd, opts.tailwind)
    await atomicWriteFile(bridgePath, bridgeCss)
    consola.success(`themeply build → ${relative(opts.cwd, bridgePath)} (Tailwind bridge)`)
  }

  return bridgePath !== undefined ? { outPath, bridgePath } : { outPath }
}

export const buildCommand = defineCommand({
  meta: {
    name: 'build',
    description: 'Compile theme.config.ts or build Atelier DTCG targets',
  },
  args: {
    config: {
      type: 'string',
      description: 'Path to the theme config file',
      default: DEFAULT_THEME_CONFIG_PATH,
    },
    profile: {
      type: 'string',
      description: 'Atelier profile (airesto). Use --config to override its DTCG resolver',
    },
    target: {
      type: 'string',
      description: 'Atelier targets (css,vue,tailwind,flutter)',
    },
    out: {
      type: 'string',
      description: 'Output path for tokens.css or target directory (default dist for --target)',
    },
    tailwind: {
      type: 'string',
      description: 'Also emit a Tailwind bridge at this path',
    },
    'ref-layer': {
      type: 'string',
      description: 'Ref-layer transport: referenced (default) | all | inline',
      default: 'referenced',
    },
    aliases: {
      type: 'string',
      description: 'Legacy alias rule name (e.g. "legacy-v0")',
    },
    prefix: {
      type: 'string',
      description: 'Optional CSS custom-property prefix (e.g. "acme" -> --acme-color-*)',
    },
    'theme-attribute': {
      type: 'string',
      description: 'Theme selector attribute emitted in tokens.css (default: data-theme)',
    },
    'tailwind-layers': {
      type: 'boolean',
      description: 'Prepend the Tailwind v4 @layer order-statement to the emitted tokens.css',
      default: false,
    },
    'bundle-dir': {
      type: 'string',
      description: 'Optional DTCG subdirectory relative to the resolver file',
    },
    'class-prefix': {
      type: 'string',
      description: 'Generated Flutter symbol prefix (default: Af)',
    },
    'tokens-file': {
      type: 'string',
      description: 'Generated Flutter tokens filename (default: aifina_tokens.g.dart)',
    },
    'invariants-file': {
      type: 'string',
      description: 'Generated Flutter protected invariants filename (default: aifina_protected_invariants.g.dart)',
    },
    densities: {
      type: 'string',
      description: 'Comma-separated density axes (comfortable,compact,touch)',
    },
    'protected-invariants': {
      type: 'string',
      description: 'Path to JSON { light: {...}, dark: {...} } custom protected color invariants',
    },
  },
  async run({ args }) {
    try {
      await runBuild({
        cwd: process.cwd(),
        config: args.config,
        out: args.out ?? (args.target === undefined ? 'tokens.css' : 'dist'),
        profile: args.profile,
        target: args.target,
        tailwind: args.tailwind,
        refLayer: args['ref-layer'] as BuildOptions['refLayer'],
        aliases: args.aliases,
        prefix: args.prefix,
        themeAttribute: args['theme-attribute'],
        tailwindLayers: args['tailwind-layers'],
        bundleDir: args['bundle-dir'],
        classPrefix: args['class-prefix'],
        tokensFileName: args['tokens-file'],
        invariantsFileName: args['invariants-file'],
        densities: args.densities,
        protectedInvariantsFile: args['protected-invariants'],
      })
    } catch (err) {
      consola.error(err instanceof Error ? err.message : String(err))
      process.exitCode = EXIT_CLI_ERROR
    }
  },
})
