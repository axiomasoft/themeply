import { cloneImmutable, compareCodeUnit } from '../internal/collections'
import { canonicalId } from './ir'
import type { IrDocument, IrMetadata, IrSource, IrToken, IrValue } from './ir'
import type { TokenType } from '../types'

const EMPTY_METADATA: IrMetadata = Object.freeze({})

function freezeMeta(metadata: IrMetadata): IrMetadata {
  const extensions = metadata.extensions
  return Object.freeze({
    ...(metadata.description !== undefined ? { description: metadata.description } : {}),
    ...(metadata.deprecated !== undefined ? { deprecated: metadata.deprecated } : {}),
    ...(extensions !== undefined
      ? { extensions: cloneImmutable(extensions) as Readonly<Record<string, unknown>> }
      : {}),
  })
}

function freezeValue(value: IrValue): IrValue {
  if (value.kind === 'composite') {
    return Object.freeze({
      kind: 'composite',
      type: 'text',
      value: Object.freeze({ ...value.value }),
    })
  }
  if (value.kind === 'alias') {
    return Object.freeze({ kind: 'alias', ref: Object.freeze([...value.ref]) })
  }
  return Object.freeze({ kind: 'literal', type: value.type, value: value.value })
}

export function irToken(input: {
  id?: string | undefined
  path: readonly string[]
  type: TokenType
  value: IrValue
  source: IrSource
  metadata?: IrMetadata | undefined
}): IrToken {
  const path = Object.freeze([...input.path])
  return Object.freeze({
    id: input.id ?? canonicalId(path),
    path,
    type: input.type,
    value: freezeValue(input.value),
    source: Object.isFrozen(input.source) ? input.source : Object.freeze({ ...input.source }),
    metadata: input.metadata === undefined ? EMPTY_METADATA : freezeMeta(input.metadata),
  })
}

function freezeTokenMap(
  input: Readonly<Record<string, readonly IrToken[]>> | undefined,
): Readonly<Record<string, readonly IrToken[]>> {
  const out: Record<string, readonly IrToken[]> = {}
  if (input !== undefined) {
    for (const name of Object.getOwnPropertyNames(input).sort(compareCodeUnit)) {
      const list = input[name]!
      const sorted = [...list].sort((a, b) => compareCodeUnit(a.id, b.id))
      Object.defineProperty(out, name, {
        value: Object.freeze(sorted),
        writable: true,
        enumerable: true,
        configurable: true,
      })
    }
  }
  return Object.freeze(out)
}

export function irDocument(input: {
  tokens: readonly IrToken[]
  sysIds: readonly string[]
  themes?: Readonly<Record<string, readonly IrToken[]>> | undefined
  themeRefs?: Readonly<Record<string, readonly IrToken[]>> | undefined
  schemes?: Readonly<Record<string, 'light' | 'dark'>> | undefined
}): IrDocument {
  const themes = freezeTokenMap(input.themes)
  const schemes: Record<string, 'light' | 'dark'> = {}
  if (input.schemes !== undefined) {
    for (const name of Object.getOwnPropertyNames(input.schemes).sort(compareCodeUnit)) {
      const scheme = input.schemes[name]!
      Object.defineProperty(schemes, name, {
        value: scheme,
        writable: true,
        enumerable: true,
        configurable: true,
      })
    }
  }

  const hasThemeRefs =
    input.themeRefs !== undefined &&
    Object.getOwnPropertyNames(input.themeRefs).some((k) => (input.themeRefs![k]?.length ?? 0) > 0)

  const sortedTokens = [...input.tokens].sort((a, b) => compareCodeUnit(a.id, b.id))
  const sortedSysIds = [...new Set(input.sysIds)].sort(compareCodeUnit)

  return Object.freeze({
    tokens: Object.freeze(sortedTokens),
    sysIds: Object.freeze(sortedSysIds),
    themes,
    ...(hasThemeRefs ? { themeRefs: freezeTokenMap(input.themeRefs) } : {}),
    schemes: Object.freeze(schemes),
  })
}

export function isIrDocument(value: unknown): value is IrDocument {
  return (
    typeof value === 'object' &&
    value !== null &&
    'tokens' in value &&
    Array.isArray((value as IrDocument).tokens) &&
    'sysIds' in value &&
    Array.isArray((value as IrDocument).sysIds)
  )
}

export function withMetadata(token: IrToken, metadata: IrMetadata): IrToken {
  return Object.freeze({ ...token, metadata: freezeMeta({ ...token.metadata, ...metadata }) })
}
