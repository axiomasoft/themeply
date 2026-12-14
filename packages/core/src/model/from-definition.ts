import { ThemeplyError } from '../errors'
import { compareCodeUnit, isTextStyleObject, isUnsafeKey, stableStringify } from '../internal/collections'
import { walkTree } from '../internal/walk'
import { isToken } from '../types'
import type { ThemeDefinition, Token, TokenType } from '../types'
import { irDocument, irToken } from './build'
import { getDtcgData, metadataIdentityKey } from './dtcg-metadata'
import type { ScopedDtcgData } from './dtcg-metadata'
import { canonicalId } from './ir'
import type { IrDocument, IrMetadata, IrSource, IrToken, IrValue } from './ir'

function valueOf(token: Token): IrValue {
  if (isToken(token.value)) {
    return { kind: 'alias', ref: token.value.path }
  }
  if (isTextStyleObject(token.value)) {
    return { kind: 'composite', type: 'text', value: token.value }
  }
  return { kind: 'literal', type: token.type, value: token.value }
}

/**
 * Iteratively collects `rootToken` and every transitive `Token` target into `into`,
 * checking declaration ownership against `owners`. Identical `Token` references or structurally
 * identical re-declarations share ownership; conflicting declarations throw `NAME_COLLISION`.
 */
function collectTokenChain(
  rootToken: Token,
  source: IrSource,
  owners: Map<string, Token>,
  seenTokens: Set<Token>,
  into: Map<string, IrToken>,
  metadataLookup?: ReadonlyMap<string, IrMetadata>,
): void {
  const stack: Token[] = [rootToken]
  while (stack.length > 0) {
    const token = stack.pop()!
    if (seenTokens.has(token)) continue
    for (const seg of token.path) {
      if (isUnsafeKey(seg)) {
        throw new ThemeplyError(
          'UNSAFE_PATH',
          `Token path segment "${seg}" is reserved and not allowed (path: ${token.path.join('.')})`,
          { path: token.path },
        )
      }
    }
    const id = canonicalId(token.path)
    const owner = owners.get(id)
    if (owner !== undefined && owner !== token) {
      const sameDeclaration =
        owner.type === token.type &&
        stableStringify(valueOf(owner)) === stableStringify(valueOf(token))
      if (!sameDeclaration) {
        throw new ThemeplyError(
          'NAME_COLLISION',
          `CSS variable for "${token.path.join('.')}" is declared by two conflicting tokens`,
          { path: token.path },
        )
      }
      seenTokens.add(token)
      if (isToken(token.value)) {
        stack.push(token.value)
      }
      continue
    }
    seenTokens.add(token)
    owners.set(id, token)

    if (!into.has(id)) {
      const metadata = metadataLookup?.get(metadataIdentityKey('base', null, token.path))
      into.set(
        id,
        irToken({
          id,
          path: token.path,
          type: token.type,
          value: valueOf(token),
          source,
          ...(metadata !== undefined ? { metadata } : {}),
        }),
      )
    }
    if (isToken(token.value)) {
      stack.push(token.value)
    }
  }
}

function patchToken(
  id: string,
  path: readonly string[],
  value: unknown,
  type: TokenType,
  source: IrSource,
  metadata: IrMetadata | undefined,
): IrToken {
  const metaField = metadata !== undefined ? { metadata } : {}
  if (isToken(value)) {
    return irToken({
      id,
      path,
      type,
      value: { kind: 'alias', ref: value.path },
      source,
      ...metaField,
    })
  }
  if (isTextStyleObject(value)) {
    return irToken({
      id,
      path,
      type: 'text',
      value: { kind: 'composite', type: 'text', value },
      source,
      ...metaField,
    })
  }
  return irToken({
    id,
    path,
    type,
    value: {
      kind: 'literal',
      type,
      value: typeof value === 'number' ? value : String(value),
    },
    source,
    ...metaField,
  })
}

/** Normalize a `ThemeDefinition` (DSL or post-DTCG facade) into immutable IR. */
export function irFromDefinition(def: ThemeDefinition, source: IrSource): IrDocument {
  const attachment: ScopedDtcgData | undefined = getDtcgData(def)
  const metadataLookup =
    attachment !== undefined && attachment.metadataByIdentity.size > 0
      ? attachment.metadataByIdentity
      : undefined
  const explicitTypes =
    attachment?.explicitTypesByIdentity !== undefined && attachment.explicitTypesByIdentity.size > 0
      ? attachment.explicitTypesByIdentity
      : undefined
  const effectiveSource: IrSource = Object.freeze(
    attachment !== undefined && source.kind === 'dsl' ? { kind: 'dtcg' } : { ...source },
  )

  const baseTokens = new Map<string, IrToken>()
  const baseOwners = new Map<string, Token>()
  const baseSeen = new Set<Token>()
  const sysIds: string[] = []
  const typeByPath = new Map<string, TokenType>()

  for (const { value } of walkTree(def.sys)) {
    if (!isToken(value)) continue
    collectTokenChain(value, effectiveSource, baseOwners, baseSeen, baseTokens, metadataLookup)
    const id = canonicalId(value.path)
    sysIds.push(id)
    typeByPath.set(id, value.type)
  }

  const themes: Record<string, readonly IrToken[]> = {}
  const themeRefs: Record<string, readonly IrToken[]> = {}

  for (const name of Object.getOwnPropertyNames(def.themes).sort(compareCodeUnit)) {
    if (isUnsafeKey(name)) {
      throw new ThemeplyError('UNSAFE_PATH', `Theme name "${name}" is reserved and not allowed`)
    }
    const patch = def.themes[name]!
    const list: IrToken[] = []
    const extraRefs = new Map<string, IrToken>()
    let themeOwners: Map<string, Token> | undefined
    let themeSeen: Set<Token> | undefined

    for (const { path, value } of walkTree(patch)) {
      for (const seg of path) {
        if (isUnsafeKey(seg)) {
          throw new ThemeplyError(
            'UNSAFE_PATH',
            `Token path segment "${seg}" is reserved and not allowed (path: ${path.join('.')})`,
            { path },
          )
        }
      }
      const id = canonicalId(path)
      const explicitThemeType = explicitTypes?.get(metadataIdentityKey('theme', name, path))
      const type =
        explicitThemeType ?? typeByPath.get(id) ?? (isToken(value) ? value.type : 'dimension')
      const themeMeta = metadataLookup?.get(metadataIdentityKey('theme', name, path))
      const token = patchToken(id, path, value, type, effectiveSource, themeMeta)
      if (isToken(value)) {
        themeOwners ??= new Map(baseOwners)
        themeSeen ??= new Set(baseSeen)
        collectTokenChain(value, effectiveSource, themeOwners, themeSeen, extraRefs, metadataLookup)
      }
      list.push(token)
    }

    Object.defineProperty(themes, name, {
      value: list,
      writable: true,
      enumerable: true,
      configurable: true,
    })
    if (extraRefs.size > 0) {
      Object.defineProperty(themeRefs, name, {
        value: [...extraRefs.values()],
        writable: true,
        enumerable: true,
        configurable: true,
      })
    }
  }

  return irDocument({
    tokens: [...baseTokens.values()],
    sysIds,
    themes,
    themeRefs,
    schemes: def.schemes,
  })
}
