import { relative, resolve } from 'node:path'
import {
  buildGraph,
  compileTheme,
  diagnosticFromThemeplyError,
  diagnosticFromUnknown,
  normalizeDsl,
  ThemeplyError,
} from '@themeply/core/compiler'
import type { AliasesOption, CompileResult, Diagnostic, IrDocument, IrGraph } from '@themeply/core/compiler'
import { KNOWN_ALIASES } from '../cli-flags'
import { loadThemeConfig } from '../load-theme'

export interface QueryContextOptions {
  readonly cwd: string
  readonly config: string
  readonly refLayer?: 'referenced' | 'all' | 'inline' | undefined
  readonly aliases?: AliasesOption | undefined
  readonly prefix?: string | undefined
}

export interface QueryContext {
  readonly configRel: string
  readonly document: IrDocument
  readonly graph: IrGraph
  readonly compile?: CompileResult
  readonly compileError?: Diagnostic
}

export function parseAliasesFlag(value: string | undefined): AliasesOption | undefined {
  if (value === undefined) return undefined
  if (!KNOWN_ALIASES.includes(value as (typeof KNOWN_ALIASES)[number])) {
    throw new Error(`Unknown --aliases rule "${value}" (expected one of: ${KNOWN_ALIASES.join(', ')})`)
  }
  return value as AliasesOption
}

/** Load theme config and compiler evidence via `compileTheme` (single compiler source of truth). */
export async function loadQueryContext(opts: QueryContextOptions): Promise<QueryContext> {
  const absConfig = resolve(opts.cwd, opts.config)
  const configRel = relative(opts.cwd, absConfig)
  const theme = await loadThemeConfig(absConfig)
  const document = normalizeDsl(theme, configRel)
  const graph = buildGraph(document)

  try {
    const compile = compileTheme(theme, {
      resolve: {
        refLayer: opts.refLayer ?? 'referenced',
        aliases: opts.aliases,
        prefix: opts.prefix,
      },
    })
    return { configRel, document, graph, compile }
  } catch (error) {
    const compileError =
      error instanceof ThemeplyError
        ? diagnosticFromThemeplyError(error)
        : diagnosticFromUnknown(error)
    return { configRel, document, graph, compileError }
  }
}

/** Successful compile shortcut used by commands that require resolved output. */
export function requireCompile(ctx: QueryContext): CompileResult {
  if (ctx.compile !== undefined) return ctx.compile
  throw new Error(ctx.compileError?.message ?? 'Theme compilation failed')
}
