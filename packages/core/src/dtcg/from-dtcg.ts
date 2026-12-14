/**
 * Import DTCG Format Module 2025.10 → `ThemeDefinition` + canonical `IrDocument`.
 */

import { defineThemeInternal } from '../define'
import { ThemeplyError } from '../errors'
import { compareCodeUnit, isTextStyleObject, isUnsafeKey } from '../internal/collections'
import { attachDtcgData, extractNodeMetadata, metadataIdentityKey } from '../model/dtcg-metadata'
import { irFromDefinition } from '../model/from-definition'
import { canonicalId } from '../model/ir'
import type { IrDocument, IrMetadata } from '../model/ir'
import { TOKEN_BRAND, isToken } from '../types'
import type { SysPatch, SysTreeInput, TextStyleValue, ThemeDefinition, Token, TokenType } from '../types'
import { formatColor } from './color'
import { createDtcgCollector, isLossyDtcgDiagnostic } from './diagnostics'
import type { DTCGCollector, DTCGDiagnostic } from './diagnostics'
import { setByPath } from './to-dtcg'
import type { DTCGColorValue, DTCGDimensionValue, DTCGDocument } from './types'

/** Options for {@link fromDTCG}. */
export interface FromDTCGOptions {
  /** Explicit base filename in multi-file bundles. */
  base?: string | undefined
  /** Explicit map `themeName -> filename` in multi-file bundles. */
  themes?: Record<string, string> | undefined
  /** Empty import behavior: `'warn'` (default) or `'error'` (`ThemeplyError('DTCG_PARSE')`). */
  onEmpty?: 'warn' | 'error' | undefined
  /** Allow lossy imports (dropped third-party `$extensions`, unsupported composites). Default `false`. */
  allowLossy?: boolean | undefined
  /** Resolver Module 2025.10 modifier inputs (`modifierName -> contextName`) to flatten multi-axis bundles. */
  inputs?: Readonly<Record<string, string>> | undefined
}

/** Import result carrying runtime `ThemeDefinition`, canonical `IrDocument`, warnings & diagnostics. */
export interface FromDTCGResult {
  definition: ThemeDefinition
  document: IrDocument
  warnings: string[]
  diagnostics: DTCGDiagnostic[]
}

interface LeafEntry {
  readonly id: string
  readonly path: readonly string[]
  readonly dtcgId: string
  readonly kind: 'value' | 'alias'
  readonly tokenType?: TokenType | undefined
  readonly value?: string | number | TextStyleValue | undefined
  readonly aliasSegments?: readonly string[] | undefined
}

const DTCG_TO_TOKEN_TYPE: Readonly<Record<string, TokenType>> = Object.freeze({
  color: 'color',
  dimension: 'dimension',
  number: 'number',
  fontFamily: 'fontFamily',
  fontWeight: 'fontWeight',
  duration: 'duration',
  cubicBezier: 'cubicBezier',
  typography: 'text',
  text: 'text',
  shadow: 'shadow',
  gradient: 'gradient',
})

function mapDtcgType(dtcgType: string | undefined): TokenType | undefined {
  if (dtcgType === undefined) return undefined
  return Object.hasOwn(DTCG_TO_TOKEN_TYPE, dtcgType) ? DTCG_TO_TOKEN_TYPE[dtcgType] : undefined
}

function isRecord(v: unknown): v is Record<string, unknown> {
  return typeof v === 'object' && v !== null && !Array.isArray(v)
}

function curlyInner(s: string): string | null {
  const t = s.trim()
  return /^\{[^{}]+\}$/.test(t) ? t.slice(1, -1) : null
}

function pointerToSegments(ref: string): string[] | null {
  if (!ref.startsWith('#/')) return null
  const segs = ref
    .slice(2)
    .split('/')
    .map((s) => s.replace(/~1/g, '/').replace(/~0/g, '~'))
  if (segs[segs.length - 1] !== '$value') return null
  return segs.slice(0, -1)
}

function dtcgValueToRaw(
  type: string | undefined,
  $value: unknown,
  path: readonly string[],
  collector: DTCGCollector,
): string | number | TextStyleValue | undefined {
  switch (type) {
    case 'color':
      if (isRecord($value) && Object.hasOwn($value, 'colorSpace')) {
        return formatColor($value as unknown as DTCGColorValue)
      }
      if (typeof $value === 'string') return $value
      collector.push('THEMEPLY_DTCG_UNRECOGNIZED_VALUE', `color token "${path.join('.')}" has an unrecognized $value, skipped`, path)
      return undefined
    case 'dimension':
    case 'duration':
      if (isRecord($value) && Object.hasOwn($value, 'value')) {
        const d = $value as unknown as DTCGDimensionValue
        return `${d.value}${d.unit}`
      }
      if (typeof $value === 'string') return $value
      collector.push('THEMEPLY_DTCG_UNRECOGNIZED_VALUE', `${type} token "${path.join('.')}" has an unrecognized $value, skipped`, path)
      return undefined
    case 'number':
      if (typeof $value === 'number') return $value
      if (typeof $value === 'string' && $value.trim() !== '' && !Number.isNaN(Number($value))) return Number($value)
      collector.push('THEMEPLY_DTCG_UNRECOGNIZED_VALUE', `number token "${path.join('.')}" has a non-numeric $value, skipped`, path)
      return undefined
    case 'fontFamily':
      if (Array.isArray($value)) return $value.join(', ')
      if (typeof $value === 'string') return $value
      collector.push('THEMEPLY_DTCG_UNRECOGNIZED_VALUE', `fontFamily token "${path.join('.')}" has an unrecognized $value, skipped`, path)
      return undefined
    case 'fontWeight':
      if (typeof $value === 'number' || typeof $value === 'string') return $value
      collector.push('THEMEPLY_DTCG_UNRECOGNIZED_VALUE', `fontWeight token "${path.join('.')}" has an unrecognized $value, skipped`, path)
      return undefined
    case 'cubicBezier':
      if (Array.isArray($value) && $value.length === 4) return `cubic-bezier(${$value.join(', ')})`
      if (typeof $value === 'string') return $value
      collector.push('THEMEPLY_DTCG_UNRECOGNIZED_VALUE', `cubicBezier token "${path.join('.')}" has an unrecognized $value, skipped`, path)
      return undefined
    case 'typography':
      return typographyToText($value, path, collector)
    case 'shadow':
    case 'gradient':
      if (typeof $value === 'string') return $value
      collector.push(
        'THEMEPLY_DTCG_COMPOSITE_UNSUPPORTED',
        `composite ${type} token "${path.join('.')}" is not supported structurally (v1), skipped`,
        path,
      )
      return undefined
    default:
      if (type === undefined) {
        collector.push(
          'THEMEPLY_DTCG_UNKNOWN_TYPE',
          `token "${path.join('.')}" has no resolvable $type (not set on the token nor inherited from a parent group, spec §5.2.2), skipped`,
          path,
        )
        return undefined
      }
      if (typeof $value === 'string' || typeof $value === 'number') return $value
      collector.push('THEMEPLY_DTCG_UNKNOWN_TYPE', `token "${path.join('.')}" has unsupported $type "${type}", skipped`, path)
      return undefined
  }
}

function typographyToText(
  $value: unknown,
  path: readonly string[],
  collector: DTCGCollector,
): TextStyleValue | undefined {
  const where = path.join('.')
  if (!isRecord($value)) {
    collector.push('THEMEPLY_DTCG_UNRECOGNIZED_VALUE', `typography token "${where}" has an unrecognized $value, skipped`, path)
    return undefined
  }
  const fs = $value.fontSize
  let size: string | undefined
  if (isRecord(fs) && Object.hasOwn(fs, 'value')) {
    const d = fs as unknown as DTCGDimensionValue
    size = `${d.value}${d.unit}`
  } else if (typeof fs === 'string') {
    size = fs
  }
  if (size === undefined) {
    collector.push('THEMEPLY_DTCG_UNRECOGNIZED_VALUE', `typography token "${where}" has no usable fontSize, skipped`, path)
    return undefined
  }
  const out: TextStyleValue = { size }
  if (typeof $value.lineHeight === 'number' || typeof $value.lineHeight === 'string') out.lineHeight = $value.lineHeight
  for (const k of Object.keys($value)) {
    if (k !== 'fontSize' && k !== 'lineHeight') {
      collector.push(
        'THEMEPLY_DTCG_TYPOGRAPHY_PARTIAL',
        `typography field "${k}" at "${where}" is not supported (only fontSize/lineHeight), ignored`,
        path,
      )
    }
  }
  return out
}

function extractBridgePath(node: Record<string, unknown>, fallbackPath: readonly string[]): readonly string[] {
  const ext = node.$extensions
  if (!isRecord(ext)) return fallbackPath
  const themeply = ext['com.themeply']
  if (!isRecord(themeply)) return fallbackPath
  const rawPath = themeply.path
  if (!Array.isArray(rawPath) || rawPath.length === 0 || !rawPath.every((s): s is string => typeof s === 'string')) {
    return fallbackPath
  }
  for (const seg of rawPath) {
    if (isUnsafeKey(seg)) {
      throw new ThemeplyError(
        'UNSAFE_PATH',
        `Token path segment "${seg}" in $extensions["com.themeply"].path is reserved and not allowed`,
        { path: rawPath },
      )
    }
  }
  return rawPath
}

function hasThirdPartyExtensions(extensions: unknown): boolean {
  if (!isRecord(extensions)) return false
  return Object.getOwnPropertyNames(extensions).some((k) => k !== 'com.themeply')
}

function extractDocumentBridges(
  doc: DTCGDocument,
): {
  entries: LeafEntry[]
  suppressedDtcgIds: Set<string>
  schemes: Record<string, 'light' | 'dark'>
} {
  const entries: LeafEntry[] = []
  const suppressedDtcgIds = new Set<string>()
  const schemes: Record<string, 'light' | 'dark'> = {}

  const ext = (doc as Record<string, unknown>).$extensions
  if (!isRecord(ext)) return { entries, suppressedDtcgIds, schemes }
  const themeply = ext['com.themeply']
  if (!isRecord(themeply)) return { entries, suppressedDtcgIds, schemes }

  if (isRecord(themeply.schemes)) {
    for (const name of Object.getOwnPropertyNames(themeply.schemes).sort(compareCodeUnit)) {
      if (isUnsafeKey(name)) continue
      const val = themeply.schemes[name]
      if (val === 'light' || val === 'dark') schemes[name] = val
    }
  }

  if (isRecord(themeply.unrepresentable)) {
    for (const [bridgeKey, rawItem] of Object.entries(themeply.unrepresentable)) {
      if (!isRecord(rawItem)) continue
      const rawType = typeof rawItem.type === 'string' ? rawItem.type : undefined
      const mappedType = mapDtcgType(rawType)
      const bridgePath: readonly string[] =
        Array.isArray(rawItem.path) && rawItem.path.length > 0 && rawItem.path.every((s): s is string => typeof s === 'string')
          ? rawItem.path
          : bridgeKey.split('.')
      if (bridgePath.some(isUnsafeKey)) continue
      if (bridgePath.length < 2) {
        throw new ThemeplyError(
          'DTCG_PARSE',
          `Top-level token "${bridgePath[0] ?? ''}" without a group is not supported in Themeply`,
          { path: bridgePath },
        )
      }
      const rawVal = rawItem.value
      const valValid =
        typeof rawVal === 'string' ||
        (typeof rawVal === 'number' && Number.isFinite(rawVal)) ||
        isTextStyleObject(rawVal)
      if (!valValid) continue

      const origId = canonicalId(bridgePath)
      const escapedDtcgKey = bridgeKey.split('#')[0]!
      const dtcgSegs = escapedDtcgKey.split('.')
      if (mappedType === 'text') {
        suppressedDtcgIds.add(canonicalId([...dtcgSegs, 'fontSize']))
        suppressedDtcgIds.add(canonicalId([...dtcgSegs, 'lineHeight']))
        suppressedDtcgIds.add(canonicalId([...bridgePath, 'fontSize']))
        suppressedDtcgIds.add(canonicalId([...bridgePath, 'lineHeight']))
      }
      entries.push({
        id: origId,
        path: bridgePath,
        dtcgId: canonicalId(dtcgSegs),
        kind: 'value',
        tokenType: mappedType,
        value: rawVal,
      })
    }
  }

  return { entries, suppressedDtcgIds, schemes }
}

interface MetadataTarget {
  readonly into: Map<string, IrMetadata>
  readonly scope: 'base' | 'theme'
  readonly theme: string | null
}

function handleToken(
  walkPath: string[],
  dtcgType: string | undefined,
  node: Record<string, unknown>,
  entries: LeafEntry[],
  suppressedDtcgIds: ReadonlySet<string>,
  collector: DTCGCollector,
  metadataTarget?: MetadataTarget,
): void {
  const effectivePath = extractBridgePath(node, walkPath)
  if (effectivePath.length < 2) {
    throw new ThemeplyError(
      'DTCG_PARSE',
      `Top-level token "${effectivePath[0] ?? ''}" without a group is not supported in Themeply (path must contain [group, ...keys])`,
      { path: effectivePath },
    )
  }

  if (metadataTarget !== undefined) {
    const meta = extractNodeMetadata(node)
    if (meta !== undefined) {
      metadataTarget.into.set(
        metadataIdentityKey(metadataTarget.scope, metadataTarget.theme, effectivePath),
        meta,
      )
    }
  }

  const walkId = canonicalId(walkPath)
  if (suppressedDtcgIds.has(walkId)) {
    // Composite `text` decomposed primitives replaced by `com.themeply.unrepresentable` entry
    return
  }

  if (node.$extensions !== undefined && hasThirdPartyExtensions(node.$extensions)) {
    collector.push(
      'THEMEPLY_DTCG_EXTENSIONS_NOT_CARRIED',
      `token "${effectivePath.join('.')}" has $extensions which are not carried into the ThemeDefinition ` +
        `(the Themeply model has no $extensions slot); reported here for round-trip awareness`,
      effectivePath,
    )
  }

  const tokenType = mapDtcgType(dtcgType)
  const $value = node.$value
  const effectiveId = canonicalId(effectivePath)

  const inner = typeof $value === 'string' ? curlyInner($value) : null
  if (inner !== null) {
    entries.push({
      id: effectiveId,
      path: effectivePath,
      dtcgId: walkId,
      kind: 'alias',
      tokenType,
      aliasSegments: inner.split('.'),
    })
    return
  }

  if (isRecord($value) && Object.hasOwn($value, '$ref')) {
    const ref = $value.$ref
    const segs = typeof ref === 'string' ? pointerToSegments(ref) : null
    if (segs !== null) {
      entries.push({
        id: effectiveId,
        path: effectivePath,
        dtcgId: walkId,
        kind: 'alias',
        tokenType,
        aliasSegments: segs,
      })
    } else {
      collector.push(
        'THEMEPLY_DTCG_UNSUPPORTED_REF',
        `unsupported $ref "${String(ref)}" at "${effectivePath.join('.')}" (only "#/…/$value" pointers supported v1), skipped`,
        effectivePath,
      )
    }
    return
  }

  const raw = dtcgValueToRaw(dtcgType, $value, effectivePath, collector)
  if (raw !== undefined) {
    entries.push({
      id: effectiveId,
      path: effectivePath,
      dtcgId: walkId,
      kind: 'value',
      tokenType,
      value: raw,
    })
  }
}

function walkDTCG(
  node: Record<string, unknown>,
  path: string[],
  inheritedType: string | undefined,
  entries: LeafEntry[],
  suppressedDtcgIds: ReadonlySet<string>,
  collector: DTCGCollector,
  metadataTarget?: MetadataTarget,
): void {
  for (const [key, child] of Object.entries(node)) {
    if (key.startsWith('$')) {
      if (key === '$root') {
        collector.push(
          'THEMEPLY_DTCG_UNSUPPORTED_ROOT',
          `$root token at "${path.join('.') || '(root)'}" is not supported (v1), skipped`,
          path,
        )
      } else if (key === '$extends') {
        collector.push(
          'THEMEPLY_DTCG_UNSUPPORTED_EXTENDS',
          `$extends at "${path.join('.') || '(root)'}" is not supported (v1), ignored`,
          path,
        )
      }
      continue
    }
    if (isUnsafeKey(key)) {
      collector.push('THEMEPLY_DTCG_UNSAFE_KEY', `unsafe key "${key}" at "${path.join('.') || '(root)'}" skipped`, path)
      continue
    }
    if (!isRecord(child)) {
      collector.push('THEMEPLY_DTCG_UNEXPECTED_NODE', `unexpected non-object at "${[...path, key].join('.')}", skipped`, [...path, key])
      continue
    }
    const here = [...path, key]
    if (Object.hasOwn(child, '$value')) {
      const extraKeys = Object.keys(child).filter((k) => !k.startsWith('$'))
      if (extraKeys.length > 0) {
        throw new ThemeplyError(
          'DTCG_PARSE',
          `token "${here.join('.')}" has "$value" alongside child key(s) ${extraKeys.join(', ')} — a token MUST NOT also be a group (spec §6.1)`,
          { path: here },
        )
      }
      handleToken(
        here,
        typeof child.$type === 'string' ? child.$type : inheritedType,
        child,
        entries,
        suppressedDtcgIds,
        collector,
        metadataTarget,
      )
    } else {
      walkDTCG(
        child,
        here,
        typeof child.$type === 'string' ? child.$type : inheritedType,
        entries,
        suppressedDtcgIds,
        collector,
        metadataTarget,
      )
    }
  }
}

function parseDtcgDocument(
  doc: DTCGDocument,
  collector: DTCGCollector,
  metadataTarget?: MetadataTarget,
): {
  entries: LeafEntry[]
  schemes: Record<string, 'light' | 'dark'>
} {
  const { entries: bridgeEntries, suppressedDtcgIds, schemes } = extractDocumentBridges(doc)
  const walkedEntries: LeafEntry[] = []
  const rootType = typeof (doc as Record<string, unknown>).$type === 'string' ? ((doc as Record<string, unknown>).$type as string) : undefined
  walkDTCG(doc, [], rootType, walkedEntries, suppressedDtcgIds, collector, metadataTarget)

  const byId = new Map<string, LeafEntry>()
  for (const e of walkedEntries) byId.set(e.id, e)
  for (const b of bridgeEntries) byId.set(b.id, b)
  return { entries: [...byId.values()], schemes }
}

function resolveAliasTargetId(
  entry: LeafEntry,
  idByDtcgId: ReadonlyMap<string, string>,
): string | undefined {
  if (!entry.aliasSegments) return undefined
  const direct = canonicalId(entry.aliasSegments)
  return idByDtcgId.get(direct) ?? direct
}

function detectDtcgAliasCycles(
  entries: readonly LeafEntry[],
  idByDtcgId: ReadonlyMap<string, string>,
  fallbackEntries?: ReadonlyMap<string, LeafEntry>,
): void {
  const byId = new Map<string, LeafEntry>(fallbackEntries ?? [])
  for (const e of entries) byId.set(e.id, e)

  const state = new Map<string, 1 | 2>() // 1 = visiting, 2 = done
  for (const start of entries) {
    if (start.kind !== 'alias' || state.get(start.id) === 2) continue
    const trail: LeafEntry[] = []
    const indexInTrail = new Map<string, number>()
    let curr: LeafEntry | undefined = start
    while (curr !== undefined && curr.kind === 'alias') {
      if (state.get(curr.id) === 2) break
      const loopAt = indexInTrail.get(curr.id)
      if (loopAt !== undefined) {
        const cycle = [...trail.slice(loopAt), curr]
        throw new ThemeplyError(
          'CYCLE',
          `Circular token reference: ${cycle.map((n) => n.path.join('.')).join(' → ')}`,
          { path: cycle[0]!.path },
        )
      }
      indexInTrail.set(curr.id, trail.length)
      trail.push(curr)
      state.set(curr.id, 1)
      const nextId = resolveAliasTargetId(curr, idByDtcgId)
      curr = nextId !== undefined ? byId.get(nextId) : undefined
    }
    for (const node of trail) state.set(node.id, 2)
  }
}

function buildTree(
  entries: readonly LeafEntry[],
  tokenById: ReadonlyMap<string, Token> | null,
  idByDtcgId: ReadonlyMap<string, string>,
  collector: DTCGCollector,
  reportUnresolved: boolean,
): Record<string, unknown> {
  const root: Record<string, unknown> = {}
  for (const e of entries) {
    let leaf: unknown
    if (e.kind === 'alias') {
      const targetId = resolveAliasTargetId(e, idByDtcgId)
      const target = targetId !== undefined ? tokenById?.get(targetId) : undefined
      if (target) {
        leaf = target
      } else {
        const targetDisplay = e.aliasSegments?.join('.') ?? ''
        if (reportUnresolved) {
          collector.push(
            'THEMEPLY_DTCG_UNRESOLVED_ALIAS',
            `unresolved alias "{${targetDisplay}}" at "${e.path.join('.')}", kept as literal string`,
            e.path,
          )
        }
        leaf = `{${targetDisplay}}`
      }
    } else {
      leaf = e.value
    }
    setByPath(root, e.path, leaf)
  }
  return root
}

function makeTopologicalToken(
  type: TokenType,
  path: readonly string[],
  value: string | number | TextStyleValue | Token,
): Token {
  return Object.freeze({
    [TOKEN_BRAND]: true as const,
    type,
    path: Object.freeze([...path]),
    value: isTextStyleObject(value) ? Object.freeze({ ...value }) : value,
  }) as Token
}

function buildTopologicalBaseTokens(
  baseEntries: readonly LeafEntry[],
  idByDtcgId: ReadonlyMap<string, string>,
  typeOverrides: ReadonlyMap<string, TokenType>,
): Map<string, Token> {
  const tokenById = new Map<string, Token>()
  const byId = new Map<string, LeafEntry>()
  for (const e of baseEntries) byId.set(e.id, e)

  const dependents = new Map<string, LeafEntry[]>()
  const queue: LeafEntry[] = []

  for (const e of baseEntries) {
    if (e.kind === 'value') {
      const explicitType = typeOverrides.get(e.id) ?? e.tokenType
      const fallbackType: TokenType =
        explicitType ??
        (isTextStyleObject(e.value)
          ? 'text'
          : typeof e.value === 'number'
            ? 'number'
            : 'dimension')
      tokenById.set(e.id, makeTopologicalToken(fallbackType, e.path, e.value!))
      queue.push(e)
    } else {
      const targetId = resolveAliasTargetId(e, idByDtcgId)
      if (targetId !== undefined && byId.has(targetId)) {
        let bucket = dependents.get(targetId)
        if (!bucket) {
          bucket = []
          dependents.set(targetId, bucket)
        }
        bucket.push(e)
      }
    }
  }

  let head = 0
  while (head < queue.length) {
    const curr = queue[head++]!
    const targetTok = tokenById.get(curr.id)!
    const deps = dependents.get(curr.id)
    if (!deps) continue
    for (const dep of deps) {
      if (tokenById.has(dep.id)) continue
      const depType = typeOverrides.get(dep.id) ?? dep.tokenType ?? targetTok.type
      tokenById.set(dep.id, makeTopologicalToken(depType, dep.path, targetTok))
      queue.push(dep)
    }
  }

  return tokenById
}

function isFileMap(files: DTCGDocument | Record<string, DTCGDocument>): boolean {
  const keys = Object.keys(files)
  return keys.length > 0 && keys.every((k) => k.endsWith('.json'))
}

function isTokensStudioMetaFile(name: string): boolean {
  const base = name.split('/').pop() ?? name
  return base === '$themes.json' || base === '$metadata.json'
}

function hasResolverShapedEntries(container: unknown, shapeKey: 'sources' | 'contexts'): boolean {
  if (!isRecord(container)) return false
  return Object.values(container).some(
    (v) => isRecord(v) && Object.hasOwn(v, shapeKey),
  )
}

function isLikelyResolver(doc: DTCGDocument): boolean {
  const d = doc as Record<string, unknown>
  if (d.version !== '2025.10') return false
  return hasResolverShapedEntries(d.sets, 'sources') || hasResolverShapedEntries(d.modifiers, 'contexts')
}

function collectLeafIds(doc: DTCGDocument): Set<string> {
  const out = new Set<string>()
  const walk = (node: Record<string, unknown>, path: string[]): void => {
    for (const [key, child] of Object.entries(node)) {
      if (key.startsWith('$') || isUnsafeKey(key)) continue
      if (!isRecord(child)) continue
      const here = [...path, key]
      if (Object.hasOwn(child, '$value')) out.add(canonicalId(extractBridgePath(child, here)))
      else walk(child, here)
    }
  }
  walk(doc, [])
  return out
}

function deepMergeDocs(a: DTCGDocument, b: DTCGDocument): DTCGDocument {
  const out: Record<string, unknown> = {}
  for (const [k, v] of Object.entries(a)) {
    if (isUnsafeKey(k)) continue
    Object.defineProperty(out, k, { value: v, writable: true, enumerable: true, configurable: true })
  }
  for (const [k, v] of Object.entries(b)) {
    if (isUnsafeKey(k)) continue
    const existing = Object.hasOwn(out, k) ? out[k] : undefined
    const bothPlainGroups =
      isRecord(v) &&
      !Object.hasOwn(v, '$value') &&
      isRecord(existing) &&
      !Object.hasOwn(existing, '$value')
    Object.defineProperty(out, k, {
      value: bothPlainGroups ? deepMergeDocs(existing as DTCGDocument, v as DTCGDocument) : v,
      writable: true,
      enumerable: true,
      configurable: true,
    })
  }
  return out
}

function resolveRefDoc(
  src: unknown,
  files: Record<string, DTCGDocument>,
  resolverName: string,
  collector: DTCGCollector,
): DTCGDocument {
  const ref = isRecord(src) ? src.$ref : undefined
  if (typeof ref !== 'string') {
    collector.push(
      'THEMEPLY_DTCG_BUNDLE_RESOLVER',
      `resolver "${resolverName}" has a non-"$ref" source (inline sets are out of scope, v1), skipped`,
    )
    return {}
  }
  const name = ref.replace(/^\.\//, '')
  if (!Object.hasOwn(files, name)) {
    throw new ThemeplyError(
      'DTCG_PARSE',
      `resolver "${resolverName}" references "${ref}" which does not resolve to a bundle file`,
    )
  }
  return files[name]!
}

function resolveModifierContexts(
  modifier: Record<string, unknown>,
  modifierName: string,
  resolverName: string,
): Record<string, unknown> {
  const contexts = modifier.contexts
  if (!isRecord(contexts) || Object.keys(contexts).length === 0) {
    throw new ThemeplyError(
      'DTCG_PARSE',
      `resolver "${resolverName}" modifier "${modifierName}" must define a non-empty "contexts" map`,
    )
  }
  if (modifier.default !== undefined) {
    if (typeof modifier.default !== 'string' || !Object.hasOwn(contexts, modifier.default)) {
      throw new ThemeplyError(
        'DTCG_PARSE',
        `resolver "${resolverName}" modifier "${modifierName}" default ${JSON.stringify(modifier.default)} does not match any context`,
      )
    }
  }
  return contexts
}

function resolvePointerInResolver(
  ref: string,
  resolver: Record<string, unknown>,
  resolverName: string,
  seen: Set<string>,
): unknown {
  if (!ref.startsWith('#/')) return undefined
  if (seen.has(ref)) {
    throw new ThemeplyError('CYCLE', `Circular $ref "${ref}" in resolver "${resolverName}"`)
  }
  seen.add(ref)
  const parts = ref
    .slice(2)
    .split('/')
    .map((s) => s.replace(/~1/g, '/').replace(/~0/g, '~'))
  if (parts[0] === 'resolutionOrder') {
    throw new ThemeplyError(
      'DTCG_PARSE',
      `resolver "${resolverName}" $ref "${ref}" must not target #/resolutionOrder`,
    )
  }
  let curr: unknown = resolver
  for (const part of parts) {
    if (!isRecord(curr) || !Object.hasOwn(curr, part)) return undefined
    curr = curr[part]
  }
  if (isRecord(curr) && typeof curr.$ref === 'string') {
    return resolvePointerInResolver(curr.$ref, resolver, resolverName, seen)
  }
  return curr
}

function resolveFromResolverDoc(
  resolver: DTCGDocument,
  resolverName: string,
  files: Record<string, DTCGDocument>,
  collector: DTCGCollector,
  inputs?: Readonly<Record<string, string>>,
): { baseDoc: DTCGDocument; themeDocs: Record<string, DTCGDocument> } {
  const d = resolver as Record<string, unknown>
  const setsRecord = isRecord(d.sets) ? d.sets : {}
  const modsRecord = isRecord(d.modifiers) ? d.modifiers : {}

  // Validate all modifiers per Resolver 2025.10 §4.1.5
  for (const [modName, modDef] of Object.entries(modsRecord)) {
    if (isUnsafeKey(modName)) continue
    if (!isRecord(modDef)) {
      throw new ThemeplyError('DTCG_PARSE', `resolver "${resolverName}" modifier "${modName}" must be an object`)
    }
    resolveModifierContexts(modDef, modName, resolverName)
  }

  // If explicit inputs are provided, evaluate resolutionOrder / sets + modifiers into a single composed baseDoc
  if (inputs !== undefined) {
    const normalizedInputs = new Map<string, string>()
    for (const [k, v] of Object.entries(inputs)) {
      if (typeof v !== 'string') {
        throw new ThemeplyError(
          'DTCG_PARSE',
          `resolver "${resolverName}" input "${k}" must be a string, got ${typeof v}`,
        )
      }
      normalizedInputs.set(k.toLowerCase(), v)
    }

    const pickContext = (modName: string, modDef: Record<string, unknown>): unknown[] => {
      const contexts = resolveModifierContexts(modDef, modName, resolverName)
      const chosen = normalizedInputs.get(modName.toLowerCase()) ?? (typeof modDef.default === 'string' ? modDef.default : undefined)
      if (chosen === undefined) {
        throw new ThemeplyError(
          'DTCG_PARSE',
          `resolver "${resolverName}" missing required input for modifier "${modName}" without default`,
        )
      }
      if (!Object.hasOwn(contexts, chosen)) {
        throw new ThemeplyError(
          'DTCG_PARSE',
          `resolver "${resolverName}" input "${modName}=${chosen}" is not a valid context`,
        )
      }
      const sources = contexts[chosen]
      if (!Array.isArray(sources)) {
        collector.push(
          'THEMEPLY_DTCG_BUNDLE_RESOLVER',
          `resolver "${resolverName}" modifier context "${chosen}" has a non-array "sources", skipped`,
        )
        return []
      }
      return sources
    }

    let baseDoc: DTCGDocument = {}
    const applySources = (sources: unknown[]): void => {
      for (const src of sources) baseDoc = deepMergeDocs(baseDoc, resolveRefDoc(src, files, resolverName, collector))
    }

    if (Array.isArray(d.resolutionOrder)) {
      const seenNames = new Set<string>()
      for (const item of d.resolutionOrder) {
        if (!isRecord(item)) {
          throw new ThemeplyError('DTCG_PARSE', `resolver "${resolverName}" resolutionOrder item must be an object`)
        }
        if (typeof item.$ref === 'string') {
          const target = resolvePointerInResolver(item.$ref, d, resolverName, new Set())
          if (!isRecord(target)) {
            throw new ThemeplyError('DTCG_PARSE', `resolver "${resolverName}" unresolved $ref "${item.$ref}"`)
          }
          const parts = item.$ref.slice(2).split('/')
          if (parts[0] === 'sets' && Array.isArray(target.sources)) {
            applySources(target.sources)
          } else if (parts[0] === 'modifiers') {
            applySources(pickContext(parts[1] ?? item.$ref, target))
          }
          continue
        }
        if (typeof item.name !== 'string' || (item.type !== 'set' && item.type !== 'modifier')) {
          throw new ThemeplyError(
            'DTCG_PARSE',
            `resolver "${resolverName}" inline resolutionOrder entry must have string name and type "set" | "modifier"`,
          )
        }
        if (seenNames.has(item.name)) {
          throw new ThemeplyError('DTCG_PARSE', `resolver "${resolverName}" duplicate resolutionOrder name "${item.name}"`)
        }
        seenNames.add(item.name)
        if (item.type === 'set') {
          if (Array.isArray(item.sources)) applySources(item.sources)
        } else {
          applySources(pickContext(item.name, item))
        }
      }
    } else {
      for (const [setName, setDef] of Object.entries(setsRecord)) {
        const sources = isRecord(setDef) ? setDef.sources : undefined
        if (!Array.isArray(sources)) {
          collector.push(
            'THEMEPLY_DTCG_BUNDLE_RESOLVER',
            `resolver "${resolverName}" set "${setName}" has no "sources" array, skipped (its tokens are dropped)`,
          )
          continue
        }
        applySources(sources)
      }
      for (const [modName, modDef] of Object.entries(modsRecord)) {
        if (isUnsafeKey(modName) || !isRecord(modDef)) continue
        applySources(pickContext(modName, modDef))
      }
    }
    return { baseDoc, themeDocs: {} }
  }

  let baseDoc: DTCGDocument = {}
  for (const [setName, setDef] of Object.entries(setsRecord)) {
    const sources = isRecord(setDef) ? setDef.sources : undefined
    if (!Array.isArray(sources)) {
      collector.push(
        'THEMEPLY_DTCG_BUNDLE_RESOLVER',
        `resolver "${resolverName}" set "${setName}" has no "sources" array, skipped (its tokens are dropped)`,
      )
      continue
    }
    for (const src of sources) baseDoc = deepMergeDocs(baseDoc, resolveRefDoc(src, files, resolverName, collector))
  }

  const themeDocs: Record<string, DTCGDocument> = {}
  const modNames = Object.keys(modsRecord)
  if (modNames.length > 1) {
    collector.push(
      'THEMEPLY_DTCG_BUNDLE_RESOLVER',
      `resolver "${resolverName}" has ${modNames.length} modifiers, only "${modNames[0]}" is used ` +
        `(pass opts.inputs to resolve multi-modifier contexts)`,
    )
  }
  const modifier = modNames.length > 0 ? modsRecord[modNames[0]!] : undefined
  const contexts = isRecord(modifier) ? modifier.contexts : undefined
  if (isRecord(contexts)) {
    for (const [ctxName, sources] of Object.entries(contexts)) {
      if (isUnsafeKey(ctxName)) continue
      if (!Array.isArray(sources)) {
        collector.push(
          'THEMEPLY_DTCG_BUNDLE_RESOLVER',
          `resolver "${resolverName}" modifier context "${ctxName}" has a non-array "sources", skipped`,
        )
        continue
      }
      if (sources.length === 0) continue
      let ctxDoc: DTCGDocument = {}
      for (const src of sources) ctxDoc = deepMergeDocs(ctxDoc, resolveRefDoc(src, files, resolverName, collector))
      Object.defineProperty(themeDocs, ctxName, {
        value: ctxDoc,
        writable: true,
        enumerable: true,
        configurable: true,
      })
    }
  }

  return { baseDoc, themeDocs }
}

function resolveFromExplicitOptions(
  candidates: Record<string, DTCGDocument>,
  opts: FromDTCGOptions,
  collector: DTCGCollector,
): { baseDoc: DTCGDocument; themeDocs: Record<string, DTCGDocument> } {
  let baseDoc: DTCGDocument = {}
  if (opts.base !== undefined) {
    if (!Object.hasOwn(candidates, opts.base)) {
      collector.push(
        'THEMEPLY_DTCG_BUNDLE_RESOLVER',
        `opts.base "${opts.base}" not found in bundle, using an empty base`,
      )
    } else {
      baseDoc = candidates[opts.base]!
    }
  }
  const themeDocs: Record<string, DTCGDocument> = {}
  if (opts.themes) {
    for (const themeName of Object.getOwnPropertyNames(opts.themes)) {
      if (isUnsafeKey(themeName)) continue
      const fileName = opts.themes[themeName]!
      if (!Object.hasOwn(candidates, fileName)) {
        collector.push(
          'THEMEPLY_DTCG_BUNDLE_RESOLVER',
          `opts.themes["${themeName}"] file "${fileName}" not found in bundle, skipped`,
        )
        continue
      }
      Object.defineProperty(themeDocs, themeName, {
        value: candidates[fileName]!,
        writable: true,
        enumerable: true,
        configurable: true,
      })
    }
  }
  return { baseDoc, themeDocs }
}

function resolveByHeuristic(
  candidates: Record<string, DTCGDocument>,
  collector: DTCGCollector,
): { baseDoc: DTCGDocument; themeDocs: Record<string, DTCGDocument> } {
  const names = Object.keys(candidates)
  if (names.length === 0) return { baseDoc: {}, themeDocs: {} }
  if (names.length === 1) return { baseDoc: candidates[names[0]!]!, themeDocs: {} }

  const idSets = new Map<string, Set<string>>()
  for (const name of names) idSets.set(name, collectLeafIds(candidates[name]!))

  let baseName = names[0]!
  let baseSize = idSets.get(baseName)!.size
  let tieNames = [baseName]
  for (const name of names.slice(1)) {
    const size = idSets.get(name)!.size
    if (size > baseSize) {
      baseName = name
      baseSize = size
      tieNames = [name]
    } else if (size === baseSize) {
      tieNames.push(name)
    }
  }
  if (tieNames.length > 1) {
    collector.push(
      'THEMEPLY_DTCG_BUNDLE_HEURISTIC',
      `bundle files ${tieNames.map((n) => `"${n}"`).join(', ')} tie for the most unique token paths — ` +
        `using "${baseName}" as the base (first in bundle order), ambiguous`,
    )
  }
  const baseIds = idSets.get(baseName)!

  const themeDocs: Record<string, DTCGDocument> = {}
  for (const name of names) {
    if (name === baseName) continue
    const ids = idSets.get(name)!
    if (ids.size === 0) {
      collector.push('THEMEPLY_DTCG_BUNDLE_HEURISTIC', `bundle file "${name}" has no recognizable tokens, skipped`)
      continue
    }
    let isSubset = true
    for (const id of ids) {
      if (!baseIds.has(id)) {
        isSubset = false
        break
      }
    }
    if (!isSubset) {
      collector.push(
        'THEMEPLY_DTCG_BUNDLE_HEURISTIC',
        `bundle file "${name}" is neither the base (fewer unique paths than "${baseName}") nor a strict patch of it, skipped`,
      )
      continue
    }
    const themeName = name.replace(/\.tokens\.json$/, '').replace(/\.json$/, '')
    if (isUnsafeKey(themeName)) continue
    if (Object.hasOwn(themeDocs, themeName)) {
      collector.push(
        'THEMEPLY_DTCG_BUNDLE_HEURISTIC',
        `bundle file "${name}" normalizes to theme name "${themeName}", which collides with another bundle file already using it, skipped`,
      )
      continue
    }
    Object.defineProperty(themeDocs, themeName, {
      value: candidates[name]!,
      writable: true,
      enumerable: true,
      configurable: true,
    })
  }
  return { baseDoc: candidates[baseName]!, themeDocs }
}

function resolveBundle(
  files: Record<string, DTCGDocument>,
  opts: FromDTCGOptions,
  collector: DTCGCollector,
): { baseDoc: DTCGDocument; themeDocs: Record<string, DTCGDocument> } {
  const candidates: Record<string, DTCGDocument> = {}
  for (const [name, doc] of Object.entries(files)) {
    if (isTokensStudioMetaFile(name)) continue
    Object.defineProperty(candidates, name, { value: doc, writable: true, enumerable: true, configurable: true })
  }

  const resolverEntries = Object.entries(candidates).filter(([, doc]) => isLikelyResolver(doc))
  if (resolverEntries.length > 0) {
    if (resolverEntries.length > 1) {
      collector.push(
        'THEMEPLY_DTCG_BUNDLE_RESOLVER',
        `bundle has ${resolverEntries.length} resolver-like documents, using "${resolverEntries[0]![0]}" and ignoring the rest`,
      )
    }
    const [resolverName, resolver] = resolverEntries[0]!
    const rest: Record<string, DTCGDocument> = {}
    for (const [name, doc] of Object.entries(candidates)) {
      if (name !== resolverName) rest[name] = doc
    }
    return resolveFromResolverDoc(resolver, resolverName, rest, collector, opts.inputs)
  }

  if (opts.base !== undefined || opts.themes !== undefined) {
    return resolveFromExplicitOptions(candidates, opts, collector)
  }

  return resolveByHeuristic(candidates, collector)
}

/**
 * Imports a DTCG Format 2025.10 document (or a multi-file bundle) into a runtime
 * {@link ThemeDefinition} and canonical {@link IrDocument} plus structured diagnostics.
 */
export function fromDTCG(
  files: DTCGDocument | Record<string, DTCGDocument>,
  opts: FromDTCGOptions = {},
): FromDTCGResult {
  const collector = createDtcgCollector()

  let baseDoc: DTCGDocument = {}
  let themeDocs: Record<string, DTCGDocument> = {}
  let fileCount = 1
  if (isFileMap(files)) {
    const map = files as Record<string, DTCGDocument>
    fileCount = Object.keys(map).length
    ;({ baseDoc, themeDocs } = resolveBundle(map, opts, collector))
  } else {
    baseDoc = files as DTCGDocument
  }

  const metadataByIdentity = new Map<string, IrMetadata>()
  const { entries: baseEntries, schemes: bridgedSchemes } = parseDtcgDocument(baseDoc, collector, {
    into: metadataByIdentity,
    scope: 'base',
    theme: null,
  })
  const baseById = new Map<string, LeafEntry>(baseEntries.map((e) => [e.id, e]))
  const idByDtcgId = new Map<string, string>()
  for (const e of baseEntries) idByDtcgId.set(e.dtcgId, e.id)

  const baseTypeOverrides = new Map<string, TokenType>()
  const explicitTypesByIdentity = new Map<string, TokenType>()
  for (const e of baseEntries) {
    if (e.tokenType !== undefined) {
      baseTypeOverrides.set(e.id, e.tokenType)
    }
  }

  detectDtcgAliasCycles(baseEntries, idByDtcgId)

  const hasBaseAliases = baseEntries.some((e) => e.kind === 'alias')
  const hasThemes = Object.getOwnPropertyNames(themeDocs).length > 0
  const tokenById =
    hasBaseAliases || hasThemes
      ? buildTopologicalBaseTokens(baseEntries, idByDtcgId, baseTypeOverrides)
      : new Map<string, Token>()

  const fullBase = buildTree(baseEntries, hasBaseAliases ? tokenById : null, idByDtcgId, collector, true)

  const themes: Record<string, unknown> = {}

  for (const name of Object.getOwnPropertyNames(themeDocs).sort(compareCodeUnit)) {
    const doc = themeDocs[name]!
    const { entries: tEntries } = parseDtcgDocument(doc, collector, {
      into: metadataByIdentity,
      scope: 'theme',
      theme: name,
    })
    const themeDtcgIdMap = new Map(idByDtcgId)
    for (const e of tEntries) themeDtcgIdMap.set(e.dtcgId, e.id)

    const kept: LeafEntry[] = []
    for (const e of tEntries) {
      const baseEntry = baseById.get(e.id)
      if (baseEntry !== undefined) {
        kept.push(e)
        if (e.tokenType !== undefined && e.tokenType !== baseEntry.tokenType) {
          explicitTypesByIdentity.set(metadataIdentityKey('theme', name, e.path), e.tokenType)
        }
      } else {
        collector.push(
          'THEMEPLY_DTCG_THEME_UNKNOWN_PATH',
          `theme "${name}" patches unknown base path "${e.path.join('.')}", skipped`,
          e.path,
        )
      }
    }

    detectDtcgAliasCycles(tEntries, themeDtcgIdMap, baseById)

    // Resolve intra-theme aliases (including theme-local helpers) iteratively before filtering to kept base paths
    const resolvedThemeById = new Map<string, Token | string | number | TextStyleValue>()
    for (const [id, tok] of tokenById) resolvedThemeById.set(id, tok)
    for (const e of tEntries) {
      if (e.kind === 'value' && e.value !== undefined) resolvedThemeById.set(e.id, e.value)
    }

    const materializableById = new Map<string, LeafEntry>()
    for (const e of kept) {
      if (e.kind === 'value') materializableById.set(e.id, e)
    }
    let remaining = tEntries.filter((e) => e.kind === 'alias')
    let progressed = true
    while (progressed && remaining.length > 0) {
      progressed = false
      const nextRemaining: LeafEntry[] = []
      for (const e of remaining) {
        const targetId = resolveAliasTargetId(e, themeDtcgIdMap)
        if (targetId !== undefined && resolvedThemeById.has(targetId)) {
          const resolvedVal = resolvedThemeById.get(targetId)!
          resolvedThemeById.set(e.id, resolvedVal)
          if (baseById.has(e.id)) {
            materializableById.set(
              e.id,
              isToken(resolvedVal)
                ? { ...e, aliasSegments: resolvedVal.path }
                : { ...e, kind: 'value', value: resolvedVal },
            )
          }
          progressed = true
        } else {
          nextRemaining.push(e)
        }
      }
      remaining = nextRemaining
    }
    for (const unresolved of remaining) {
      if (baseById.has(unresolved.id)) materializableById.set(unresolved.id, unresolved)
    }
    const materializable = [...materializableById.values()]

    Object.defineProperty(themes, name, {
      value: buildTree(materializable, tokenById, themeDtcgIdMap, collector, true),
      writable: true,
      enumerable: true,
      configurable: true,
    })
  }

  const definition = defineThemeInternal(
    {
      base: fullBase as SysTreeInput,
      themes: themes as Record<string, SysPatch<SysTreeInput>>,
      ...(Object.getOwnPropertyNames(bridgedSchemes).length > 0 ? { schemes: bridgedSchemes } : {}),
    },
    baseTypeOverrides,
  )

  attachDtcgData(definition, { metadataByIdentity, explicitTypesByIdentity })

  const irSource = opts.base !== undefined ? { kind: 'dtcg' as const, file: opts.base } : { kind: 'dtcg' as const }
  const document = irFromDefinition(definition, irSource)

  if (document.sysIds.length === 0) {
    const msg = `0 tokens parsed from ${fileCount} file(s): none matched base/theme detection`
    if (opts.onEmpty === 'error') throw new ThemeplyError('DTCG_PARSE', msg)
    collector.push('THEMEPLY_DTCG_EMPTY_IMPORT', msg)
  }

  if (opts.allowLossy !== true && collector.diagnostics.some((d) => isLossyDtcgDiagnostic(d.code))) {
    const lossy = collector.diagnostics.filter((d) => isLossyDtcgDiagnostic(d.code))
    throw new ThemeplyError(
      'DTCG_LOSSY_IMPORT',
      `DTCG import would lose interchange data (${lossy.length} lossy diagnostic(s)); pass allowLossy: true to proceed. First: ${lossy[0]!.message}`,
    )
  }

  return {
    definition,
    document,
    warnings: collector.warnings,
    diagnostics: collector.diagnostics,
  }
}
