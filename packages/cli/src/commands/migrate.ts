import { defineCommand } from 'citty'
import {
  EXIT_CLI_ERROR,
  emitCliError,
  parseOutputFormatFlag,
  parseRefLayerFlag,
  writeStdout,
} from '../cli-flags'
import { DEFAULT_THEME_CONFIG_PATH } from '../constants'
import {
  buildMigratePayload,
  formatSemanticPayload,
  loadQueryContext,
  parseAliasesFlag,
  semanticExitCode,
} from '../query'
import type { CliOutputFormat } from '../query'

export interface MigrateOptions {
  cwd: string
  fromConfig: string
  toConfig: string
  format: CliOutputFormat
  refLayer?: 'referenced' | 'all' | 'inline' | undefined
  aliases?: string | undefined
  prefix?: string | undefined
}

export async function runMigrate(opts: MigrateOptions): Promise<{ exitCode: number; output: string }> {
  const refLayer = parseRefLayerFlag(opts.refLayer)
  const loadOpts = {
    refLayer,
    aliases: parseAliasesFlag(opts.aliases),
    prefix: opts.prefix,
  }
  const fromCtx = await loadQueryContext({ cwd: opts.cwd, config: opts.fromConfig, ...loadOpts })
  const toCtx = await loadQueryContext({ cwd: opts.cwd, config: opts.toConfig, ...loadOpts })
  const payload = buildMigratePayload(fromCtx, toCtx)
  const output = formatSemanticPayload(payload, opts.format)
  return { exitCode: semanticExitCode(payload), output }
}

export const migrateCommand = defineCommand({
  meta: {
    name: 'migrate',
    description: 'Dry-run migration hints between two theme configs (never writes sources)',
  },
  args: {
    from: {
      type: 'positional',
      description: 'Path to the source/baseline theme config',
      required: true,
    },
    to: {
      type: 'positional',
      description: 'Path to the target theme config',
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
      const { exitCode, output } = await runMigrate({
        cwd: process.cwd(),
        fromConfig: args.from,
        toConfig: args.to,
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
