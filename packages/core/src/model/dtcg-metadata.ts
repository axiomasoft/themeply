import { cloneImmutable, deepFreeze, isUnsafeKey } from '../internal/collections'
import { canonicalId } from './ir'
import type { IrMetadata } from './ir'
import type { ThemeDefinition, TokenType } from '../types'

export type MetadataScope = 'base' | 'theme'

export type MetadataIdentity = readonly [
  scope: MetadataScope,
  theme: string | null,
  path: readonly string[],
]

export interface ScopedDtcgData {
  readonly metadataByIdentity: ReadonlyMap<string, IrMetadata>
  readonly explicitTypesByIdentity?: ReadonlyMap<string, TokenType> | undefined
}

const DTCG_ATTACHMENT = new WeakMap<ThemeDefinition, ScopedDtcgData>()

function isRecord(v: unknown): v is Record<string, unknown> {
  return typeof v === 'object' && v !== null && !Array.isArray(v)
}

export function metadataIdentityKey(
  scope: MetadataScope,
  theme: string | null,
  path: readonly string[],
): string {
  return JSON.stringify([scope, scope === 'base' ? null : theme, [...path]])
}

export function attachDtcgData(def: ThemeDefinition, data: ScopedDtcgData): void {
  DTCG_ATTACHMENT.set(def, Object.freeze({ ...data }))
}

export function getDtcgData(def: ThemeDefinition): ScopedDtcgData | undefined {
  return DTCG_ATTACHMENT.get(def)
}

export function extractNodeMetadata(node: Record<string, unknown>): IrMetadata | undefined {
  const draft: {
    description?: string
    deprecated?: boolean | string
    extensions?: Readonly<Record<string, unknown>>
  } = {}
  if (typeof node.$description === 'string') draft.description = node.$description
  if (typeof node.$deprecated === 'boolean' || typeof node.$deprecated === 'string') {
    draft.deprecated = node.$deprecated
  }
  if (isRecord(node.$extensions)) {
    const cleanExt = cloneImmutable(node.$extensions) as Record<string, unknown>
    if (Object.getOwnPropertyNames(cleanExt).length > 0) {
      draft.extensions = deepFreeze(cleanExt)
    }
  }
  if (
    draft.description === undefined &&
    draft.deprecated === undefined &&
    draft.extensions === undefined
  ) {
    return undefined
  }
  return Object.freeze(draft) as IrMetadata
}

/**
 * Collect DTCG `$description` / `$deprecated` / `$extensions` keyed by canonical id (when
 * collecting flat) or scoped `MetadataIdentity` key (when `scope` is passed).
 */
export function collectDtcgMetadata(
  node: unknown,
  path: readonly string[] = [],
  into: Map<string, IrMetadata> = new Map(),
  scope?: { readonly scope: MetadataScope; readonly theme: string | null },
): Map<string, IrMetadata> {
  if (!isRecord(node)) return into
  if (Object.hasOwn(node, '$value')) {
    const meta = extractNodeMetadata(node)
    if (meta !== undefined) {
      const extObj = meta.extensions?.['com.themeply']
      const bridgePath =
        isRecord(extObj) &&
        Array.isArray(extObj.path) &&
        extObj.path.every((s): s is string => typeof s === 'string')
          ? extObj.path
          : path
      const key =
        scope !== undefined
          ? metadataIdentityKey(scope.scope, scope.theme, bridgePath)
          : canonicalId(bridgePath)
      into.set(key, meta)
    }
    return into
  }
  for (const [key, child] of Object.entries(node)) {
    if (key.startsWith('$') || isUnsafeKey(key)) continue
    collectDtcgMetadata(child, [...path, key], into, scope)
  }
  return into
}
