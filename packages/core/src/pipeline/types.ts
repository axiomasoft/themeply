import type { Diagnostic } from '../diagnostics/types'
import type { IrDocument } from '../model/ir'
import type { NamingOptions } from '../naming'
import type { ResolveOptions } from '../resolve'
import type { SerializeCssOptions } from '../serialize'
import type { ResolvedTheme, SysTreeInput, ThemeDefinition } from '../types'

/** Compiler version contributing to every fingerprint. Keep in lockstep with package.json. */
export const COMPILER_VERSION = '0.0.0'

export const COMPILER_STAGES = [
  'normalize',
  'validate',
  'resolve',
  'transform',
  'validate-output',
  'emit',
] as const

export type CompilerStage = (typeof COMPILER_STAGES)[number]

export type ExtensionCapability = 'normalizer' | 'validator' | 'transform' | 'format'

/** Formatters receive resolved output only — they cannot re-resolve a theme. */
export interface FormatInput {
  readonly resolved: ResolvedTheme
  readonly options: Readonly<SerializeCssOptions>
}

export interface CompilerExtension {
  readonly name: string
  readonly version: string
  readonly apiVersion: 1
  readonly stage: CompilerStage
  readonly capability: ExtensionCapability
  /** Required cache contribution. Empty/missing is rejected. */
  readonly cacheKey: string
  readonly deterministic: true
  readonly order?: number | undefined
  /** Must be omitted or false. Async hooks are rejected (sync-first). */
  readonly async?: boolean | undefined
  readonly normalize?: ((document: IrDocument) => IrDocument) | undefined
  readonly validate?:
    | ((input: {
        readonly document: IrDocument
        readonly resolved?: ResolvedTheme
      }) => readonly Diagnostic[])
    | undefined
  readonly transform?: ((resolved: ResolvedTheme, document: IrDocument) => ResolvedTheme) | undefined
  readonly format?: ((input: FormatInput) => string) | undefined
}

export interface CompilerOptions {
  readonly resolve?: ResolveOptions | undefined
  readonly serialize?: SerializeCssOptions | undefined
  /**
   * Cache contribution for a custom `resolve.aliases` function.
   * Built-in `'legacy-v0'` needs no extra key.
   */
  readonly aliasesCacheKey?: string | undefined
  readonly extensions?: readonly CompilerExtension[] | undefined
}

export interface DeclaredExtension {
  readonly name: string
  readonly version: string
  readonly apiVersion: 1
  readonly stage: CompilerStage
  readonly capability: ExtensionCapability
  readonly cacheKey: string
  readonly deterministic: true
  readonly order: number
  readonly async: false
}

export interface CompilerContext {
  readonly compilerVersion: typeof COMPILER_VERSION
  readonly stages: typeof COMPILER_STAGES
  readonly resolve: Readonly<NamingOptions & Pick<ResolveOptions, 'refLayer'>> & {
    readonly aliases: 'legacy-v0' | 'custom' | undefined
    readonly aliasesCacheKey?: string | undefined
  }
  readonly serialize: Readonly<Required<Omit<SerializeCssOptions, 'layer' | 'banner' | 'colorSchemeStrategy'>> & {
    readonly layer: string | false
    readonly banner: string | false
    readonly colorSchemeStrategy: 'selector' | 'light-dark' | 'hybrid'
  }>
  readonly extensions: readonly DeclaredExtension[]
}

export interface CompileResult<TTheme extends string = string> {
  readonly document: IrDocument
  readonly resolved: ResolvedTheme<TTheme>
  readonly css: string
  readonly artifacts: Readonly<Record<string, string>>
  readonly fingerprint: string
  readonly diagnostics: readonly Diagnostic[]
  readonly context: CompilerContext
}

export interface Compiler {
  readonly context: CompilerContext
  compile<TSys extends SysTreeInput = SysTreeInput, TTheme extends string = string>(
    theme: ThemeDefinition<TSys, TTheme> | IrDocument,
  ): CompileResult<TTheme>
}
