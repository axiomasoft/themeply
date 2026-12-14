import { readFileSync } from 'node:fs'
import { consola } from 'consola'
import { ThemeplyError, diagnosticFromUnknown, formatDiagnostics } from '@themeply/core/compiler'
import type { CliOutputFormat } from './query/types'

export const EXIT_OK = 0
export const EXIT_CHECK_FAILED = 1
export const EXIT_CLI_ERROR = 2

export const KNOWN_REF_LAYERS = ['referenced', 'all', 'inline'] as const
export type RefLayerOption = (typeof KNOWN_REF_LAYERS)[number]

export const KNOWN_ALIASES = ['legacy-v0'] as const
export type KnownAliasOption = (typeof KNOWN_ALIASES)[number]

export const KNOWN_FORMATS = ['pretty', 'json', 'github'] as const

export function parseRefLayerFlag(value: string | undefined): RefLayerOption | undefined {
  if (value === undefined) return undefined
  if (!KNOWN_REF_LAYERS.includes(value as RefLayerOption)) {
    throw new Error(`Invalid --ref-layer "${value}" (expected one of: ${KNOWN_REF_LAYERS.join(', ')})`)
  }
  return value as RefLayerOption
}

export function parseOutputFormatFlag(value: string | undefined): CliOutputFormat {
  const fmt = (value ?? 'pretty') as CliOutputFormat
  if (!KNOWN_FORMATS.includes(fmt)) {
    throw new Error(`Invalid --format "${value}" (expected pretty, json, or github)`)
  }
  return fmt
}

export function writeStdout(text: string): void {
  if (text.length === 0) return
  process.stdout.write(text.endsWith('\n') ? text : `${text}\n`)
}

export function emitCliError(
  err: unknown,
  format: CliOutputFormat,
  fallbackPretty?: () => void,
): void {
  const message = err instanceof Error ? err.message : String(err)
  const code = err instanceof ThemeplyError ? err.code : 'THEMEPLY_CLI_ERROR'
  if (format === 'json') {
    writeStdout(JSON.stringify({ ok: false, error: { code, message } }))
    return
  }
  if (format === 'github') {
    writeStdout(formatDiagnostics([diagnosticFromUnknown(err)], 'github'))
    return
  }
  if (fallbackPretty) fallbackPretty()
  else consola.error(message)
}

export function readCliVersion(): string {
  try {
    const raw = readFileSync(new URL('../package.json', import.meta.url), 'utf8')
    const parsed = JSON.parse(raw) as { version?: string }
    return typeof parsed.version === 'string' ? parsed.version : '0.0.0'
  } catch {
    return '0.0.0'
  }
}
