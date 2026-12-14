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
  buildInspectPayload,
  formatQueryPayload,
  loadQueryContext,
  parseAliasesFlag,
  queryExitCode,
} from '../query'
import type { CliOutputFormat } from '../query'

export interface InspectOptions {
  cwd: string
  config: string
  format: CliOutputFormat
  refLayer?: 'referenced' | 'all' | 'inline' | undefined
  aliases?: string | undefined
  prefix?: string | undefined
}

export async function runInspect(opts: InspectOptions): Promise<{ exitCode: number; output: string }> {
  const ctx = await loadQueryContext({
    cwd: opts.cwd,
    config: opts.config,
    refLayer: parseRefLayerFlag(opts.refLayer),
    aliases: parseAliasesFlag(opts.aliases),
    prefix: opts.prefix,
  })
  const payload = buildInspectPayload(ctx)
  const output = formatQueryPayload(payload, opts.format)
  return { exitCode: queryExitCode(payload), output }
}

export const inspectCommand = defineCommand({
  meta: {
    name: 'inspect',
    description: 'Summarize compiled theme state, fingerprint and diagnostics',
  },
  args: {
    config: {
      type: 'string',
      description: 'Path to the theme config file',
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
      const { exitCode, output } = await runInspect({
        cwd: process.cwd(),
        config: args.config,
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
