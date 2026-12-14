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
  buildDoctorPayload,
  formatSemanticPayload,
  loadQueryContext,
  parseAliasesFlag,
  semanticExitCode,
} from '../query'
import type { CliOutputFormat } from '../query'

export interface DoctorOptions {
  cwd: string
  config: string
  baseline?: string | undefined
  format: CliOutputFormat
  refLayer?: 'referenced' | 'all' | 'inline' | undefined
  aliases?: string | undefined
  prefix?: string | undefined
}

export async function runDoctor(opts: DoctorOptions): Promise<{ exitCode: number; output: string }> {
  const refLayer = parseRefLayerFlag(opts.refLayer)
  const loadOpts = {
    refLayer,
    aliases: parseAliasesFlag(opts.aliases),
    prefix: opts.prefix,
  }
  const ctx = await loadQueryContext({ cwd: opts.cwd, config: opts.config, ...loadOpts })
  const baselineCtx =
    opts.baseline !== undefined
      ? await loadQueryContext({ cwd: opts.cwd, config: opts.baseline, ...loadOpts })
      : undefined
  const payload = buildDoctorPayload(ctx, baselineCtx)
  const output = formatSemanticPayload(payload, opts.format)
  return { exitCode: semanticExitCode(payload), output }
}

export const doctorCommand = defineCommand({
  meta: {
    name: 'doctor',
    description: 'Non-mutating theme health checks and optional baseline diff hints',
  },
  args: {
    config: {
      type: 'string',
      description: 'Path to the theme config file',
      default: DEFAULT_THEME_CONFIG_PATH,
    },
    baseline: {
      type: 'string',
      description: 'Optional baseline config for semantic diff and migration hints',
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
      const { exitCode, output } = await runDoctor({
        cwd: process.cwd(),
        config: args.config,
        baseline: args.baseline,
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
