/**
 * Theme contracts & Standard Schema v1 validation (`defineContract`, `validateThemeContract`).
 * Zero runtime dependencies: embeds the structural `StandardSchemaV1` interface directly.
 */

import { aggregateDiagnostics } from './diagnostics/aggregate'
import type { Diagnostic } from './diagnostics/types'
import { ThemeplyError } from './errors'
import { canonicalPathKey, compareCodeUnit, isUnsafeKey } from './internal/collections'
import type { CompilerExtension } from './pipeline/types'
import type { IrDocument } from './model/ir'
import type { ResolvedTheme, ResolvedToken, TokenType } from './types'

/** Structural Standard Schema v1 interface compatible with Zod, Valibot, ArkType, etc. */
export interface StandardSchemaV1<Input = unknown, Output = Input> {
  readonly '~standard': {
    readonly version: 1
    readonly vendor: string
    readonly validate: (
      value: unknown,
    ) =>
      | { readonly value: Output; readonly issues?: undefined }
      | {
          readonly issues: readonly {
            readonly message: string
            readonly path?: readonly (PropertyKey | { readonly key: PropertyKey })[] | undefined
          }[]
        }
      | Promise<unknown>
    readonly types?: { readonly input: Input; readonly output: Output } | undefined
  }
}

export interface ContractTokenRule {
  readonly type: TokenType
  readonly required?: boolean | undefined
  readonly schema?: StandardSchemaV1 | undefined
  readonly description?: string | undefined
}

export interface ContractContrastPairSpec {
  readonly fg: string
  readonly bg: string
  readonly usage: 'body' | 'text' | 'large' | 'non-text'
}

export interface ThemeContractSpec {
  readonly name?: string | undefined
  readonly tokens: Readonly<Record<string, ContractTokenRule>>
  readonly contrastPairs?: readonly ContractContrastPairSpec[] | undefined
}

export interface ThemeContract {
  readonly name?: string | undefined
  readonly tokens: Readonly<Record<string, ContractTokenRule>>
  readonly contrastPairs: readonly ContractContrastPairSpec[]
}

function isPromiseLike(value: unknown): value is PromiseLike<unknown> {
  return (
    value !== null &&
    (typeof value === 'object' || typeof value === 'function') &&
    typeof (value as { then?: unknown }).then === 'function'
  )
}

function parseDottedPath(raw: string): string[] {
  return raw.split('.').filter((s) => s.length > 0)
}

/**
 * Defines an immutable theme schema contract specifying required token paths, types, optional
 * Standard Schema v1 validators, and semantic contrast pairs.
 */
export function defineContract(spec: ThemeContractSpec): ThemeContract {
  const tokens: Record<string, ContractTokenRule> = {}
  for (const key of Object.getOwnPropertyNames(spec.tokens).sort(compareCodeUnit)) {
    if (isUnsafeKey(key)) {
      throw new ThemeplyError('UNSAFE_PATH', `Contract token key "${key}" is reserved and not allowed`)
    }
    const rule = spec.tokens[key]!
    Object.defineProperty(tokens, key, {
      value: Object.freeze({ ...rule }),
      writable: true,
      enumerable: true,
      configurable: true,
    })
  }
  const contrastPairs = Object.freeze((spec.contrastPairs ?? []).map((p) => Object.freeze({ ...p })))
  return Object.freeze({
    ...(spec.name !== undefined ? { name: spec.name } : {}),
    tokens: Object.freeze(tokens),
    contrastPairs,
  })
}

/**
 * Validates a {@link ResolvedTheme} against a {@link ThemeContract}, returning structured
 * diagnostics (never mutating `resolved` or `contract`).
 */
export function validateThemeContract(
  contract: ThemeContract,
  resolved: ResolvedTheme,
): readonly Diagnostic[] {
  const byPathKey = new Map<string, ResolvedToken>()
  for (const token of resolved.tokens) {
    const key = canonicalPathKey(token.path)
    if (!byPathKey.has(key)) byPathKey.set(key, token)
  }

  const diagnostics: Diagnostic[] = []
  const producer = contract.name ? `contract:${contract.name}` : 'defineContract'

  for (const rawPath of Object.getOwnPropertyNames(contract.tokens).sort(compareCodeUnit)) {
    const rule = contract.tokens[rawPath]!
    const segs = parseDottedPath(rawPath)
    const token = byPathKey.get(canonicalPathKey(segs))
    if (token === undefined) {
      if (rule.required !== false) {
        diagnostics.push({
          code: 'THEMEPLY_VALIDATION_FAILED',
          severity: 'error',
          message: `Contract requires token "${rawPath}" of type "${rule.type}", but it is missing`,
          path: segs,
          provenance: { stage: 'validate-output', producer },
        })
      }
      continue
    }

    if (token.type !== rule.type) {
      diagnostics.push({
        code: 'THEMEPLY_VALIDATION_FAILED',
        severity: 'error',
        message: `Contract expected token "${rawPath}" to have type "${rule.type}", got "${token.type}"`,
        path: segs,
        provenance: { stage: 'validate-output', producer },
      })
      continue
    }

    if (rule.schema !== undefined) {
      const result = rule.schema['~standard'].validate(token.value)
      if (isPromiseLike(result)) {
        result.then(undefined, () => {})
        throw new ThemeplyError(
          'BAD_VALUE',
          `Async StandardSchemaV1 validator is not supported for synchronous contract validation at "${rawPath}"`,
          { path: segs },
        )
      }
      if ('issues' in result && result.issues !== undefined && result.issues.length > 0) {
        const msg = result.issues.map((issue) => issue.message).join('; ')
        diagnostics.push({
          code: 'THEMEPLY_VALIDATION_FAILED',
          severity: 'error',
          message: `Contract validation failed for "${rawPath}": ${msg}`,
          path: segs,
          provenance: { stage: 'validate-output', producer },
        })
      }
    }
  }

  return aggregateDiagnostics(diagnostics)
}

/**
 * Wraps a {@link ThemeContract} as a deterministic `validate-output` {@link CompilerExtension}.
 */
export function createContractValidatorExtension(contract: ThemeContract): CompilerExtension {
  const sortedKeys = Object.getOwnPropertyNames(contract.tokens).sort(compareCodeUnit)
  const signature = JSON.stringify(
    sortedKeys.map((k) => [k, contract.tokens[k]!.type, contract.tokens[k]!.required !== false]),
  )
  const ext: CompilerExtension = {
    name: contract.name ? `contract-${contract.name}` : 'contract-validator',
    version: '1.0.0',
    apiVersion: 1,
    stage: 'validate-output',
    capability: 'validator',
    cacheKey: `contract:${signature}`,
    deterministic: true,
    validate({ resolved }: { readonly document: IrDocument; readonly resolved?: ResolvedTheme }) {
      if (!resolved) return []
      return validateThemeContract(contract, resolved)
    },
  }
  return Object.freeze(ext)
}
