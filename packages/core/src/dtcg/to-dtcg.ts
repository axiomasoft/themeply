/**
 * Export Themeply models (`ThemeDefinition` or `IrDocument`) to DTCG Format Module 2025.10.
 */

import { compareCodeUnit, isUnsafeKey, sortPlainKeys } from '../internal/collections'
import { isIrDocument } from '../model/build'
import { irFromDefinition } from '../model/from-definition'
import { canonicalId } from '../model/ir'
import type { IrDocument, IrMetadata, IrToken } from '../model/ir'
import { ThemeplyError } from '../errors'
import { parseColor } from './color'
import { createDtcgCollector } from './diagnostics'
import type { DTCGCollector, DTCGDiagnostic } from './diagnostics'
import type { DTCGDocument, DTCGToken } from './types'
import type { TextStyleValue, ThemeDefinition, TokenType } from '../types'

/** Export options for {@link toDTCG}. */
export interface ToDTCGOptions {
  /** Emit one patch file per theme (`<theme>.tokens.json`). Default `true`; `false` emits base only. */
  splitThemes?: boolean | undefined
  /** Emit `themeply.resolver.json` (Resolver Module 2025.10). Default `true` when themes exist. */
  resolverFile?: boolean | undefined
}

/** Export bundle: `<filename> -> DTCGDocument` + structured warnings/diagnostics. */
export interface DTCGExport {
  files: Record<string, DTCGDocument>
  warnings: string[]
  diagnostics: DTCGDiagnostic[]
}

const TYPE_TO_DTCG: Readonly<Record<TokenType, string>> = Object.freeze({
  color: 'color',
  dimension: 'dimension',
  number: 'number',
  fontFamily: 'fontFamily',
  fontWeight: 'fontWeight',
  duration: 'duration',
  cubicBezier: 'cubicBezier',
  shadow: 'shadow',
  gradient: 'gradient',
  text: 'typography',
})

/** Assigns a leaf into a DTCG tree via `Object.defineProperty` while blocking unsafe keys. */
export function setByPath(root: Record<string, unknown>, path: readonly string[], leaf: unknown): void {
  let node = root
  for (let i = 0; i < path.length; i++) {
    const key = path[i]!
    if (isUnsafeKey(key)) {
      throw new ThemeplyError(
        'UNSAFE_PATH',
        `Token path segment "${key}" is reserved and not allowed (path: ${path.join('.')})`,
      )
    }
    if (i === path.length - 1) {
      Object.defineProperty(node, key, { value: leaf, writable: true, enumerable: true, configurable: true })
      break
    }
    if (!Object.hasOwn(node, key)) {
      Object.defineProperty(node, key, { value: {}, writable: true, enumerable: true, configurable: true })
    }
    node = node[key] as Record<string, unknown>
  }
}

function splitDimension(s: string): { value: number; unit: string } | null {
  const m = /^(-?\d*\.?\d+)([a-z%]+)$/i.exec(s.trim())
  if (!m) return null
  return { value: Number(m[1]), unit: m[2]! }
}

/** DTCG 2025.10 §8.2.1 permits only `px` and `rem` on structural dimension values. */
function toDTCGDimension(s: string): { value: number; unit: 'px' | 'rem' } | null {
  const parsed = splitDimension(s)
  if (!parsed || (parsed.unit !== 'px' && parsed.unit !== 'rem')) return null
  return { value: parsed.value, unit: parsed.unit }
}

function splitDuration(s: string): { value: number; unit: string } | null {
  const m = /^(-?\d*\.?\d+)(ms|s)$/i.exec(s.trim())
  if (!m) return null
  return { value: Number(m[1]), unit: m[2]! }
}

function splitCubicBezier(s: string): number[] | null {
  const m = /^cubic-bezier\(([^)]+)\)$/i.exec(s.trim())
  if (!m) return null
  const nums = m[1]!.split(',').map((p) => Number(p.trim()))
  if (nums.length !== 4 || nums.some(Number.isNaN)) return null
  return nums
}

const NAMED_EASINGS: Readonly<Record<string, readonly number[]>> = Object.freeze({
  linear: [0, 0, 1, 1],
  ease: [0.25, 0.1, 0.25, 1],
  'ease-in': [0.42, 0, 1, 1],
  'ease-out': [0, 0, 0.58, 1],
  'ease-in-out': [0.42, 0, 0.58, 1],
})

function toDTCGCubicBezier(s: string): number[] | null {
  const explicit = splitCubicBezier(s)
  if (explicit) return explicit
  const key = s.trim().toLowerCase()
  return Object.hasOwn(NAMED_EASINGS, key) ? [...NAMED_EASINGS[key]!] : null
}

type RawLeaf = string | number | TextStyleValue

function needsSegmentEscape(seg: string): boolean {
  return seg.startsWith('$') || /[.{}]/.test(seg)
}

function escapeDTCGSegment(seg: string): string {
  if (!needsSegmentEscape(seg)) return seg
  const prefixed = seg.startsWith('$') ? `x${seg}` : seg
  return prefixed.replace(/[.{}\s]+/g, '-').replace(/^-+|-+$/g, '') || 'x'
}

interface EscapedEntry {
  readonly id: string
  readonly path: readonly string[]
}

/**
 * Escapes every segment cleanly for DTCG (`$`, `.`, `{`, `}`) while keying both source and
 * escaped paths by `canonicalId(...)` so dotted segments like `['space', '1.5']` never collide
 * silently with multi-segment `['space', '1', '5']` (N09).
 */
function toDTCGPath(
  path: readonly string[],
  pathMap: Map<string, EscapedEntry>,
  originalId?: string,
): readonly string[] {
  let hasSpecial = false
  for (let i = 0; i < path.length; i++) {
    if (needsSegmentEscape(path[i]!)) {
      hasSpecial = true
      break
    }
  }
  const origId = originalId ?? canonicalId(path)
  const escaped = hasSpecial ? path.map(escapeDTCGSegment) : path
  const escapedId = hasSpecial ? canonicalId(escaped) : origId
  const seen = pathMap.get(escapedId)
  if (seen !== undefined && seen.id !== origId) {
    throw new ThemeplyError(
      'DTCG_NAME_COLLISION',
      `DTCG token names "${seen.path.join('.')}" and "${path.join('.')}" both escape to "${escaped.join('.')}" — rename one of the tokens`,
      { path },
    )
  }
  if (seen === undefined) {
    pathMap.set(escapedId, { id: origId, path })
  }
  return escaped
}

function attachTokenMetadataAndPath(
  node: Record<string, unknown>,
  originalPath: readonly string[],
  dtcgPath: readonly string[],
  metadata: IrMetadata | undefined,
): void {
  if (metadata?.description !== undefined) node.$description = metadata.description
  if (metadata?.deprecated !== undefined) node.$deprecated = metadata.deprecated

  const hasExtensions =
    metadata?.extensions !== undefined && Object.getOwnPropertyNames(metadata.extensions).length > 0
  const needsPathBridge =
    originalPath.length !== dtcgPath.length || originalPath.some((seg, i) => seg !== dtcgPath[i])

  if (hasExtensions || needsPathBridge) {
    const extOut: Record<string, unknown> = hasExtensions
      ? (sortPlainKeys(metadata!.extensions) as Record<string, unknown>)
      : {}
    if (needsPathBridge) {
      const prevThemeply =
        typeof extOut['com.themeply'] === 'object' &&
        extOut['com.themeply'] !== null &&
        !Array.isArray(extOut['com.themeply'])
          ? (extOut['com.themeply'] as Record<string, unknown>)
          : {}
      extOut['com.themeply'] = { ...prevThemeply, path: [...originalPath] }
    }
    node.$extensions = extOut
  }
}

interface UnrepresentableEntry {
  type: string
  value: unknown
  path?: readonly string[]
}

type Bridge = Record<string, UnrepresentableEntry>

function addToBridge(
  bridge: Bridge,
  originalPath: readonly string[],
  dtcgPath: readonly string[],
  entry: Omit<UnrepresentableEntry, 'path'>,
): void {
  const baseKey = dtcgPath.join('.')
  let key = baseKey
  let suffix = 2
  while (Object.hasOwn(bridge, key)) {
    key = `${baseKey}#${suffix++}`
  }
  const hasWeirdSegments = canonicalId(originalPath) !== canonicalId(dtcgPath) || originalPath.some((s) => s.includes('.'))
  bridge[key] = hasWeirdSegments ? { ...entry, path: [...originalPath] } : entry
}

function attachRootBridge(
  doc: DTCGDocument,
  bridge: Bridge,
  customSchemes?: Readonly<Record<string, 'light' | 'dark'>>,
): void {
  const hasBridge = Object.keys(bridge).length > 0
  const hasSchemes = customSchemes !== undefined && Object.keys(customSchemes).length > 0
  if (!hasBridge && !hasSchemes) return

  const themeplyExt: Record<string, unknown> = {}
  if (hasBridge) themeplyExt.unrepresentable = bridge
  if (hasSchemes) themeplyExt.schemes = customSchemes

  const existingExt =
    typeof (doc as Record<string, unknown>).$extensions === 'object' &&
    (doc as Record<string, unknown>).$extensions !== null
      ? ((doc as Record<string, unknown>).$extensions as Record<string, unknown>)
      : {}
  ;(doc as Record<string, unknown>).$extensions = {
    ...existingExt,
    'com.themeply': themeplyExt,
  }
}

interface ValueResult {
  ok: boolean
  dtcgValue?: unknown
  original?: unknown
}

function toDTCGValue(
  type: TokenType,
  value: RawLeaf,
  path: readonly string[],
  collector: DTCGCollector,
): ValueResult {
  switch (type) {
    case 'color': {
      if (typeof value !== 'string') return { ok: true, dtcgValue: value }
      const parsed = parseColor(value)
      if (parsed) return { ok: true, dtcgValue: parsed }
      collector.push(
        'THEMEPLY_DTCG_EXPORT_UNREPRESENTABLE',
        `color token "${path.join('.')}" is not representable as a DTCG structural value ("${value}"), skipped and bridged via $extensions`,
        path,
      )
      return { ok: false, original: value }
    }
    case 'dimension': {
      if (typeof value !== 'string') return { ok: true, dtcgValue: value }
      const dim = toDTCGDimension(value)
      if (dim) return { ok: true, dtcgValue: dim }
      collector.push(
        'THEMEPLY_DTCG_EXPORT_UNREPRESENTABLE',
        `dimension token "${path.join('.')}" has a unit unsupported by DTCG (spec §8.2.1 — only px/rem; got "${value}"), skipped and bridged via $extensions`,
        path,
      )
      return { ok: false, original: value }
    }
    case 'duration':
      return { ok: true, dtcgValue: typeof value === 'string' ? (splitDuration(value) ?? value) : value }
    case 'number':
      return { ok: true, dtcgValue: typeof value === 'number' ? value : Number(value) }
    case 'fontFamily':
      return {
        ok: true,
        dtcgValue: typeof value === 'string' && value.includes(',') ? value.split(',').map((s) => s.trim()) : value,
      }
    case 'fontWeight':
      return { ok: true, dtcgValue: value }
    case 'cubicBezier': {
      if (typeof value !== 'string') return { ok: true, dtcgValue: value }
      const bezier = toDTCGCubicBezier(value)
      if (bezier) return { ok: true, dtcgValue: bezier }
      collector.push(
        'THEMEPLY_DTCG_EXPORT_UNREPRESENTABLE',
        `cubicBezier token "${path.join('.')}" is not a recognized easing ("${value}"), skipped and bridged via $extensions`,
        path,
      )
      return { ok: false, original: value }
    }
    default:
      return { ok: true, dtcgValue: value }
  }
}

function emitText(
  ts: TextStyleValue,
  originalPath: readonly string[],
  dtcgPath: readonly string[],
  collector: DTCGCollector,
  bridge: Bridge,
): Record<string, DTCGToken> | null {
  const where = originalPath.join('.')
  addToBridge(bridge, originalPath, dtcgPath, { type: 'text', value: ts })
  const dim = toDTCGDimension(ts.size)
  if (!dim) {
    collector.push(
      'THEMEPLY_DTCG_EXPORT_UNREPRESENTABLE',
      `text token "${where}" has a fontSize unit unsupported by DTCG dimension ("${ts.size}"), skipped and bridged via $extensions`,
      originalPath,
    )
    return null
  }
  collector.push(
    'THEMEPLY_DTCG_EXPORT_TEXT_DEGRADED',
    `text token "${where}" emitted as dimension/number primitives, not DTCG "typography" (spec §9.8 requires fontFamily/fontWeight/letterSpacing, out of scope for the Themeply text model); original composite bridged via $extensions`,
    originalPath,
  )
  const group: Record<string, DTCGToken> = { fontSize: { $type: 'dimension', $value: dim } }
  if (ts.lineHeight !== undefined) {
    const lh = typeof ts.lineHeight === 'number' ? ts.lineHeight : Number(ts.lineHeight)
    if (!Number.isNaN(lh)) group.lineHeight = { $type: 'number', $value: lh }
  }
  return group
}

function emitLeaf(
  type: TokenType,
  value: RawLeaf,
  originalPath: readonly string[],
  dtcgPath: readonly string[],
  collector: DTCGCollector,
  bridge: Bridge,
): DTCGToken | Record<string, DTCGToken> | null {
  if (type === 'text') return emitText(value as TextStyleValue, originalPath, dtcgPath, collector, bridge)
  if (type === 'shadow' || type === 'gradient') {
    collector.push(
      'THEMEPLY_DTCG_EXPORT_UNREPRESENTABLE',
      `${type} token "${originalPath.join('.')}" has no DTCG structural form (v1 scope, P-D60), skipped and bridged via $extensions as a legacy string`,
      originalPath,
    )
    addToBridge(bridge, originalPath, dtcgPath, { type, value })
    return null
  }
  const result = toDTCGValue(type, value, originalPath, collector)
  if (!result.ok) {
    addToBridge(bridge, originalPath, dtcgPath, { type, value: result.original })
    return null
  }
  return { $type: TYPE_TO_DTCG[type], $value: result.dtcgValue }
}

function placeToken(
  doc: DTCGDocument,
  token: IrToken,
  allTokenLookup: ReadonlyMap<string, IrToken>,
  emitted: Set<string>,
  refQueue: IrToken[],
  collector: DTCGCollector,
  bridge: Bridge,
  pathMap: Map<string, EscapedEntry>,
): void {
  if (emitted.has(token.id)) return
  emitted.add(token.id)

  const dtcgPath = toDTCGPath(token.path, pathMap, token.id)
  if (token.value.kind === 'alias') {
    const targetId = canonicalId(token.value.ref)
    const targetPath = toDTCGPath(token.value.ref, pathMap, targetId)
    const node: DTCGToken = { $type: TYPE_TO_DTCG[token.type], $value: `{${targetPath.join('.')}}` }
    attachTokenMetadataAndPath(node as unknown as Record<string, unknown>, token.path, dtcgPath, token.metadata)
    setByPath(doc as Record<string, unknown>, dtcgPath, node)
    const targetToken = allTokenLookup.get(targetId)
    if (targetToken) refQueue.push(targetToken)
    return
  }

  const rawLeaf: RawLeaf =
    token.value.kind === 'composite' ? token.value.value : token.value.value
  const node = emitLeaf(token.type, rawLeaf, token.path, dtcgPath, collector, bridge)
  if (node === null) return
  attachTokenMetadataAndPath(node as Record<string, unknown>, token.path, dtcgPath, token.metadata)
  setByPath(doc as Record<string, unknown>, dtcgPath, node)
}

function pickResolverDefaultKey(themeNames: readonly string[]): string {
  const taken = new Set(themeNames)
  if (!taken.has('default')) return 'default'
  if (!taken.has('base')) return 'base'
  let i = 2
  while (taken.has(`base-${i}`)) i++
  return `base-${i}`
}

function nonDefaultSchemes(doc: IrDocument): Readonly<Record<string, 'light' | 'dark'>> | undefined {
  const keys = Object.getOwnPropertyNames(doc.schemes).sort(compareCodeUnit)
  if (keys.length === 0) return undefined
  const onlyDefaultDark = keys.length === 1 && keys[0] === 'dark' && doc.schemes['dark'] === 'dark' && Object.hasOwn(doc.themes, 'dark')
  if (onlyDefaultDark) return undefined
  const out: Record<string, 'light' | 'dark'> = {}
  for (const k of keys) out[k] = doc.schemes[k]!
  return out
}

/**
 * Exports a {@link ThemeDefinition} or {@link IrDocument} to DTCG Format 2025.10 multi-file bundle.
 */
export function toDTCG(input: ThemeDefinition | IrDocument, opts: ToDTCGOptions = {}): DTCGExport {
  const splitThemes = opts.splitThemes ?? true
  const doc = isIrDocument(input) ? input : irFromDefinition(input, { kind: 'dsl' })
  const collector = createDtcgCollector()
  const pathMap = new Map<string, EscapedEntry>()

  const allTokensById = new Map<string, IrToken>()
  for (const t of doc.tokens) allTokensById.set(t.id, t)
  const themeRefs = doc.themeRefs ?? {}
  for (const name of Object.getOwnPropertyNames(themeRefs).sort(compareCodeUnit)) {
    for (const refTok of themeRefs[name]!) {
      if (!allTokensById.has(refTok.id)) allTokensById.set(refTok.id, refTok)
    }
  }

  const baseDoc: DTCGDocument = {}
  const baseBridge: Bridge = {}
  const emitted = new Set<string>()
  const refQueue: IrToken[] = []

  const sysIdSet = new Set(doc.sysIds)
  for (const token of doc.tokens) {
    if (!sysIdSet.has(token.id)) continue
    placeToken(baseDoc, token, allTokensById, emitted, refQueue, collector, baseBridge, pathMap)
  }
  while (refQueue.length > 0) {
    placeToken(baseDoc, refQueue.shift()!, allTokensById, emitted, refQueue, collector, baseBridge, pathMap)
  }

  const files: Record<string, DTCGDocument> = { 'base.tokens.json': baseDoc }
  const themeNameList = Object.getOwnPropertyNames(doc.themes)

  if (themeNameList.includes('base')) {
    throw new ThemeplyError(
      'DTCG_NAME_COLLISION',
      'Theme name "base" collides with the reserved "base.tokens.json" filename — rename the theme',
    )
  }

  if (splitThemes) {
    for (const name of themeNameList) {
      const patchTokens = doc.themes[name]!
      const refsForTheme = themeRefs[name]
      let themeAllById: ReadonlyMap<string, IrToken> = allTokensById
      if (refsForTheme && refsForTheme.length > 0) {
        const scoped = new Map(allTokensById)
        for (const refTok of refsForTheme) scoped.set(refTok.id, refTok)
        themeAllById = scoped
      }
      const themeDoc: DTCGDocument = {}
      const themeBridge: Bridge = {}
      for (const token of patchTokens) {
        const dtcgPath = toDTCGPath(token.path, pathMap, token.id)
        if (token.value.kind === 'alias') {
          const targetId = canonicalId(token.value.ref)
          const targetPath = toDTCGPath(token.value.ref, pathMap, targetId)
          const node: DTCGToken = { $type: TYPE_TO_DTCG[token.type], $value: `{${targetPath.join('.')}}` }
          attachTokenMetadataAndPath(node as unknown as Record<string, unknown>, token.path, dtcgPath, token.metadata)
          setByPath(themeDoc as Record<string, unknown>, dtcgPath, node)
          const targetTok = themeAllById.get(targetId)
          if (targetTok) refQueue.push(targetTok)
          continue
        }
        const rawLeaf: RawLeaf = token.value.kind === 'composite' ? token.value.value : token.value.value
        const node = emitLeaf(token.type, rawLeaf, token.path, dtcgPath, collector, themeBridge)
        if (node === null) continue
        attachTokenMetadataAndPath(node as Record<string, unknown>, token.path, dtcgPath, token.metadata)
        setByPath(themeDoc as Record<string, unknown>, dtcgPath, node)
      }
      attachRootBridge(themeDoc, themeBridge)
      files[`${name}.tokens.json`] = themeDoc
    }

    while (refQueue.length > 0) {
      placeToken(baseDoc, refQueue.shift()!, allTokensById, emitted, refQueue, collector, baseBridge, pathMap)
    }

    if ((opts.resolverFile ?? true) && themeNameList.length > 0) {
      const contexts: Record<string, unknown[]> = {}
      for (const name of themeNameList) contexts[name] = [{ $ref: `./${name}.tokens.json` }]
      const defaultKey = pickResolverDefaultKey(themeNameList)
      contexts[defaultKey] = []
      files['themeply.resolver.json'] = {
        version: '2025.10',
        sets: { base: { sources: [{ $ref: './base.tokens.json' }] } },
        modifiers: { theme: { contexts, default: defaultKey } },
        resolutionOrder: [{ $ref: '#/sets/base' }, { $ref: '#/modifiers/theme' }],
      }
    }
  }

  attachRootBridge(baseDoc, baseBridge, nonDefaultSchemes(doc))
  return {
    files,
    warnings: collector.warnings,
    diagnostics: collector.diagnostics,
  }
}
