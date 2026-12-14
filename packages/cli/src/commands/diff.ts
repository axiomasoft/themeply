import { defineCommand } from 'citty'
import {
  EXIT_CLI_ERROR,
  emitCliError,
  parseOutputFormatFlag,
  parseRefLayerFlag,
  writeStdout,
} from '../cli-flags'
import { DEFAULT_THEME_CONFIG_PATH } from '../constants'
import { buildSemanticDiff, formatSemanticPayload, loadQueryContext, parseAliasesFlag, semanticExitCode } from '../query'
import type { CliOutputFormat } from '../query'

export interface DiffOptions {
  cwd: string
  oldConfig: string
  newConfig: string
  format: CliOutputFormat
  refLayer?: 'referenced' | 'all' | 'inline' | undefined
  aliases?: string | undefined
  prefix?: string | undefined
}

export async function runDiff(opts: DiffOptions): Promise<{ exitCode: number; output: string }> {
  const refLayer = parseRefLayerFlag(opts.refLayer)
  const loadOpts = {
    refLayer,
    aliases: parseAliasesFlag(opts.aliases),
    prefix: opts.prefix,
  }
  const oldCtx = await loadQueryContext({ cwd: opts.cwd, config: opts.oldConfig, ...loadOpts })
  const newCtx = await loadQueryContext({ cwd: opts.cwd, config: opts.newConfig, ...loadOpts })
  const payload = buildSemanticDiff(oldCtx, newCtx)
  const output = formatSemanticPayload(payload, opts.format)
  return { exitCode: semanticExitCode(payload), output }
}

export const diffCommand = defineCommand({
  meta: {
    name: 'diff',
    description: 'Semantic diff between two theme configs (versioned change classes)',
  },
  args: {
    old: {
      type: 'positional',
      description: 'Path to the baseline theme config',
      required: true,
    },
    new: {
      type: 'positional',
      description: 'Path to the new theme config',
      required: false,
      default: DEFAULT_THEME_CONFIG_PATH,
    },
    format: {
      type: 'string',
      description: 'Output format: pretty, json, or github (diagnostics annotations)',
      default: 'pretty',
    },
    'ref-layer': {
      type: 'string',
      description: 'Passed to the compiler resolve step (same as themeply build)',
    },
    aliases: {
      type: 'string',
      description: 'Alias rule name (e.g. legacy-v0)',
    },
    prefix: {
      type: 'string',
      description: 'Optional CSS custom-property prefix matching build options',
    },
  },
  async run({ args }) {
    let format: CliOutputFormat = 'pretty'
    try {
      format = parseOutputFormatFlag(args.format)
      const { exitCode, output } = await runDiff({
        cwd: process.cwd(),
        oldConfig: args.old,
        newConfig: args.new,
        format,
        refLayer: parseRefLayerFlag(args['ref-layer']),
        aliases: args.aliases,
        prefix: args.prefix,
      })
      writeStdout(output)
      process.exitCode = exitCode
    } catch (err) {
      emitCliError(err, format)
      process.exitCode = EXIT_CLI_ERROR
    }
  },
})
