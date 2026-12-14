import { defineCommand } from 'citty'
import { consola } from 'consola'
import { diagnosticFromUnknown, formatDiagnostics } from '@themeply/core/compiler'
import {
  EXIT_CLI_ERROR,
  emitCliError,
  parseOutputFormatFlag,
  parseRefLayerFlag,
  writeStdout,
} from '../cli-flags'
import { DEFAULT_THEME_CONFIG_PATH } from '../constants'
import {
  buildGraphPayload,
  formatQueryPayload,
  loadQueryContext,
  parseAliasesFlag,
  queryExitCode,
} from '../query'
import type { CliOutputFormat } from '../query'

export interface GraphOptions {
  cwd: string
  config: string
  format: CliOutputFormat
  refLayer?: 'referenced' | 'all' | 'inline' | undefined
  aliases?: string | undefined
  prefix?: string | undefined
}

export async function runGraph(opts: GraphOptions): Promise<{ exitCode: number; output: string }> {
  const ctx = await loadQueryContext({
    cwd: opts.cwd,
    config: opts.config,
    refLayer: parseRefLayerFlag(opts.refLayer),
    aliases: parseAliasesFlag(opts.aliases),
    prefix: opts.prefix,
  })
  const payload = buildGraphPayload(ctx)
  const output = formatQueryPayload(payload, opts.format)
  return { exitCode: queryExitCode(payload), output }
}

export const graphCommand = defineCommand({
  meta: {
    name: 'graph',
    description: 'Emit the alias reference graph (deterministic order, capped output)',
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
      const { exitCode, output } = await runGraph({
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
      emitCliError(err, format, () => {
        consola.error(formatDiagnostics([diagnosticFromUnknown(err)], 'pretty'))
      })
      process.exitCode = EXIT_CLI_ERROR
    }
  },
})
