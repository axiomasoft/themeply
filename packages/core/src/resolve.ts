/**
 * IR-native token resolver (P1.4): collapses alias chains over validated graph analysis,
 * enforces unit & collision invariants, applies naming once, and returns a deeply frozen
 * {@link ResolvedTheme}. Both `resolveTheme()` and `compileTheme()` share this engine.
 */

import { legacyV0Alias } from './aliases/legacy-v0'
import {
  assertSafeAttributeValue,
  assertSafeColorScheme,
  assertSafeCustomPropertyName,
  assertSafeDeclarationValue,
} from './css-safety'
import { ThemeplyError } from './errors'
import {
  GRAPH_MAX_DEPTH,
  analyzeDocument,
  compareCanonicalId,
} from './graph/build'
import type { DocumentAnalysis, GraphIssue, IrGraph } from './graph/build'
import { compareCodeUnit } from './internal/collections'
import { irFromDefinition } from './model/from-definition'
import { canonicalId } from './model/ir'
import type { IrDocument, IrPath, IrToken } from './model/ir'
import { formatTextVarNames, formatVarName } from './naming'
import type { NamingOptions } from './naming'
import type { AliasesOption } from './aliases/legacy-v0'
import type {
  CssVarName,
  ResolvedTheme,
  ResolvedToken,
  SysTreeInput,
  TextStyleValue,
  ThemeDefinition,
  TokenType,
} from './types'

/** Resolver options: naming prefix, legacy aliases, and ref-layer emission strategy. */
export interface ResolveOptions extends NamingOptions {
  /** Legacy aliases: `'legacy-v0'` | custom rule function | `undefined` (none). */
  aliases?: AliasesOption | undefined
  /**
   * Ref-layer emission mode (P-D13):
   *  - `'referenced'` (default) — emit only direct alias targets as CSS vars;
   *  - `'all'` — emit every transitively reachable ref token;
   *  - `'inline'` — inline final resolved values into sys tokens with no ref vars.
   */
  refLayer?: 'referenced' | 'all' | 'inline' | undefined
}

const BARE_NUMBER_RE = /^[+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:e[+-]?\d+)?$/i

function isNonZeroBareNumber(raw: string): boolean {
  const trimmed = raw.trim()
  if (trimmed === '' || !BARE_NUMBER_RE.test(trimmed)) return false
  return Number(trimmed) !== 0
}

type ResolvedLeafValue = string | number | TextStyleValue

function irLeafValue(token: IrToken): ResolvedLeafValue {
  if (token.value.kind === 'composite') return token.value.value
  if (token.value.kind === 'literal') return token.value.value
  throw new ThemeplyError('CYCLE', `Unresolved alias token ${token.path.join('.')}`, { path: token.path })
}

function resolveIrChain(
  start: IrToken,
  nodes: ReadonlyMap<string, IrToken>,
): { finalValue: ResolvedLeafValue; chain: IrToken[] } {
  const chain: IrToken[] = []
  let current = start
  while (current.value.kind === 'alias') {
    const next = nodes.get(canonicalId(current.value.ref))
    if (!next) {
      throw new ThemeplyError('UNKNOWN_PATH', `Missing token reference: ${current.value.ref.join('.')}`, {
        path: current.value.ref,
      })
    }
    chain.push(next)
    current = next
  }
  return { finalValue: irLeafValue(current), chain }
}

function findGraphForIssue(analysis: DocumentAnalysis, issue: GraphIssue): IrGraph {
  if (analysis.base.issues.includes(issue)) return analysis.base
  for (const graph of analysis.themes.values()) {
    if (graph.issues.includes(issue)) return graph
  }
  return analysis.base
}

function reconstructCycleMessage(analysis: DocumentAnalysis, issue: Extract<GraphIssue, { code: 'CYCLE' }>): string {
  const scopeGraph = findGraphForIssue(analysis, issue)
  const startId = issue.nodes[0]
  if (startId === undefined || scopeGraph.nodes.get(startId)?.value.kind !== 'alias') {
    return `Circular token reference: ${issue.paths.map((p) => p.join('.')).join(' → ')}`
  }
  const walk: IrPath[] = []
  const seenAt = new Map<string, number>()
  let currId: string | undefined = startId
  while (currId !== undefined) {
    const tok = scopeGraph.nodes.get(currId)
    if (!tok) break
    const repeatIdx = seenAt.get(currId)
    walk.push(tok.path)
    if (repeatIdx !== undefined) {
      return `Circular token reference: ${walk.slice(repeatIdx).map((p) => p.join('.')).join(' → ')}`
    }
    seenAt.set(currId, walk.length - 1)
    if (tok.value.kind !== 'alias') break
    currId = canonicalId(tok.value.ref)
  }
  return `Circular token reference: ${issue.paths.map((p) => p.join('.')).join(' → ')}`
}

/** Throw deterministic public `ThemeplyError` for the highest-priority blocking graph issue. */
export function throwGraphFailure(analysis: DocumentAnalysis): void {
  const issues = analysis.issues
  const depth = issues.find((issue) => issue.code === 'DEPTH')
  if (depth) {
    throw new ThemeplyError(
      'CYCLE',
      `Token reference chain exceeds GRAPH_MAX_DEPTH (${GRAPH_MAX_DEPTH}) at ${depth.from}`,
    )
  }
  const missing = issues.find((issue) => issue.code === 'MISSING_REF')
  if (missing) {
    throw new ThemeplyError(
      'UNKNOWN_PATH',
      `Missing token reference: ${missing.ref.join('.')}`,
      { path: missing.ref },
    )
  }
  const cycle = issues.find((issue) => issue.code === 'CYCLE')
  if (cycle) {
    throw new ThemeplyError(
      'CYCLE',
      reconstructCycleMessage(analysis, cycle),
      cycle.paths[0] !== undefined ? { path: cycle.paths[0] } : {},
    )
  }
}

function sameResolvedValue(a: ResolvedLeafValue, b: ResolvedLeafValue): boolean {
  if (typeof a === 'object' && a !== null && typeof b === 'object' && b !== null) {
    const aLh = a.lineHeight === undefined ? undefined : String(a.lineHeight)
    const bLh = b.lineHeight === undefined ? undefined : String(b.lineHeight)
    return a.size === b.size && aLh === bLh
  }
  if ((typeof a === 'object' && a !== null) || (typeof b === 'object' && b !== null)) return false
  return String(a) === String(b)
}

function defineOwnProp<T>(target: Record<string, T>, key: string, value: T): void {
  Object.defineProperty(target, key, {
    value,
    writable: true,
    enumerable: true,
    configurable: true,
  })
}

/**
 * Resolves a validated {@link IrDocument} + {@link DocumentAnalysis} directly into a deeply
 * frozen {@link ResolvedTheme}. Shared by both `resolveTheme()` and `compileTheme()`.
 */
export function resolveDocument<TTheme extends string = string>(
  doc: IrDocument,
  analysis: DocumentAnalysis,
  opts: ResolveOptions = {},
): ResolvedTheme<TTheme> {
  const schemes: Record<string, 'light' | 'dark'> = {}
  for (const name of Object.getOwnPropertyNames(doc.schemes).sort(compareCodeUnit)) {
    const scheme = doc.schemes[name]!
    assertSafeColorScheme(scheme, `Color scheme of '${name}'`)
    defineOwnProp(schemes, name, scheme)
  }
  Object.freeze(schemes)

  throwGraphFailure(analysis)

  const refLayer = opts.refLayer ?? 'referenced'
  const aliasRule = opts.aliases === 'legacy-v0' ? legacyV0Alias : opts.aliases

  const vars: Record<string, string> = {}
  const aliases: { alias: CssVarName; target: CssVarName }[] = []
  const breakpoints: Record<string, { value: string; px: number | null }> = {}

  const nameOwners = new Map<string, string>()
  function claim(varName: string, path: readonly string[], tokenId: string): void {
    const prev = nameOwners.get(varName)
    if (prev === undefined) {
      assertSafeCustomPropertyName(varName, `CSS variable name of token '${path.join('.')}'`)
      nameOwners.set(varName, tokenId)
      return
    }
    if (prev !== tokenId) {
      const prevDisplay = prev.startsWith('[')
        ? (JSON.parse(prev) as string[]).join('.')
        : prev
      throw new ThemeplyError(
        'NAME_COLLISION',
        `CSS variable "${varName}" is produced by conflicting tokens/aliases: ` +
          `"${prevDisplay}" and "${path.join('.')}"`,
        { path },
      )
    }
  }

  function materialize(
    tokenId: string,
    path: readonly string[],
    type: TokenType,
    finalValue: ResolvedLeafValue,
    directTarget: IrToken | undefined,
    directTargetValue: ResolvedLeafValue | undefined,
    into: ResolvedToken[],
    emitVars: boolean,
  ): void {
    const group = path[0] ?? ''
    const frozenPath = Object.freeze([...path])

    if (typeof finalValue === 'object' && finalValue !== null) {
      if (typeof finalValue.size !== 'string' || isNonZeroBareNumber(finalValue.size)) {
        throw new ThemeplyError(
          'BAD_VALUE',
          `Text token '${path.join('.')}' size must be a string with units`,
          { path },
        )
      }
      const names = formatTextVarNames(path, opts)
      assertSafeDeclarationValue(finalValue.size, `Value of token '${path.join('.')}'`)
      claim(names.size, path, tokenId)

      const targetTextNames = directTarget !== undefined ? formatTextVarNames(directTarget.path, opts) : undefined
      into.push(
        Object.freeze(
          targetTextNames !== undefined
            ? { path: frozenPath, varName: names.size, type, value: finalValue.size, ref: targetTextNames.size }
            : { path: frozenPath, varName: names.size, type, value: finalValue.size },
        ),
      )
      if (emitVars) {
        defineOwnProp(
          vars,
          names.size,
          targetTextNames !== undefined ? `var(${targetTextNames.size})` : finalValue.size,
        )
      }

      if (finalValue.lineHeight !== undefined) {
        const lh = String(finalValue.lineHeight)
        assertSafeDeclarationValue(lh, `Line height of token '${path.join('.')}'`)
        claim(names.lineHeight, path, tokenId)
        const targetHasLineHeight =
          typeof directTargetValue === 'object' &&
          directTargetValue !== null &&
          directTargetValue.lineHeight !== undefined
        const lhRef = targetTextNames !== undefined && targetHasLineHeight ? targetTextNames.lineHeight : undefined
        into.push(
          Object.freeze(
            lhRef !== undefined
              ? { path: frozenPath, varName: names.lineHeight, type, value: lh, ref: lhRef }
              : { path: frozenPath, varName: names.lineHeight, type, value: lh },
          ),
        )
        if (emitVars) {
          defineOwnProp(vars, names.lineHeight, lhRef !== undefined ? `var(${lhRef})` : lh)
        }
      }
      return
    }

    if (
      type === 'dimension' &&
      (typeof finalValue === 'number' || (typeof finalValue === 'string' && isNonZeroBareNumber(finalValue)))
    ) {
      throw new ThemeplyError(
        'BAD_VALUE',
        `Dimension token '${path.join('.')}' must be a string with units, got ${JSON.stringify(finalValue)}`,
        { path },
      )
    }

    const valueStr = typeof finalValue === 'number' ? String(finalValue) : finalValue
    assertSafeDeclarationValue(valueStr, `Value of token '${path.join('.')}'`)
    const varName = formatVarName(path, opts)
    claim(varName, path, tokenId)
    const directRef = directTarget !== undefined ? formatVarName(directTarget.path, opts) : undefined
    into.push(
      Object.freeze(
        directRef !== undefined
          ? { path: frozenPath, varName, type, value: valueStr, ref: directRef }
          : { path: frozenPath, varName, type, value: valueStr },
      ),
    )

    if (emitVars) {
      defineOwnProp(vars, varName, directRef !== undefined ? `var(${directRef})` : valueStr)
      if (group === 'breakpoint') {
        const name = path.slice(1).join('-')
        const m = /^(\d+(?:\.\d+)?)px$/.exec(valueStr)
        defineOwnProp(breakpoints, name, Object.freeze({ value: valueStr, px: m ? Number(m[1]) : null }))
      }
    }
  }

  const baseNodes = analysis.base.nodes
  const sysIdSet = new Set(doc.sysIds)
  const sysTokens: IrToken[] = [...sysIdSet]
    .sort(compareCanonicalId)
    .map((id) => baseNodes.get(id))
    .filter((tok): tok is IrToken => tok !== undefined)

  const refTokensMap = new Map<string, IrToken>()
  const baseChains = new Map<string, { finalValue: ResolvedLeafValue; chain: IrToken[] }>()

  for (const token of sysTokens) {
    const resolvedChain = resolveIrChain(token, baseNodes)
    baseChains.set(token.id, resolvedChain)
    if (refLayer === 'inline') continue
    const links = refLayer === 'all' ? resolvedChain.chain : resolvedChain.chain.slice(0, 1)
    for (const ref of links) {
      if (sysIdSet.has(ref.id)) continue
      refTokensMap.set(ref.id, ref)
    }
  }

  const refTokens = [...refTokensMap.values()].sort((a, b) => compareCanonicalId(a.id, b.id))
  const emittedBaseIds = new Set<string>([...sysIdSet, ...refTokensMap.keys()])

  function directTargetOf(
    token: IrToken,
    scopeNodes: ReadonlyMap<string, IrToken>,
    allowedTargetIds: ReadonlySet<string> = emittedBaseIds,
  ): { target: IrToken; targetValue: ResolvedLeafValue } | undefined {
    if (refLayer === 'inline' || token.value.kind !== 'alias') return undefined
    const targetId = canonicalId(token.value.ref)
    if (!allowedTargetIds.has(targetId)) return undefined
    const target = scopeNodes.get(targetId)
    if (!target) return undefined
    const targetValue = resolveIrChain(target, scopeNodes).finalValue
    return { target, targetValue }
  }

  const refResolved: ResolvedToken[] = []
  for (const token of refTokens) {
    const { finalValue } = resolveIrChain(token, baseNodes)
    const direct = directTargetOf(token, baseNodes)
    materialize(token.id, token.path, token.type, finalValue, direct?.target, direct?.targetValue, refResolved, true)
  }

  const sysResolved: ResolvedToken[] = []
  for (const token of sysTokens) {
    const { finalValue } = baseChains.get(token.id)!
    const direct = directTargetOf(token, baseNodes)
    materialize(token.id, token.path, token.type, finalValue, direct?.target, direct?.targetValue, sysResolved, true)
  }

  const themesOut: Record<string, readonly ResolvedToken[]> = {}
  for (const themeName of Object.getOwnPropertyNames(doc.themes).sort(compareCodeUnit)) {
    assertSafeAttributeValue(themeName, 'Theme name')
    const overlayGraph = analysis.themes.get(themeName)
    if (!overlayGraph) continue
    const overlayNodes = overlayGraph.nodes
    const rawPatchTokens = doc.themes[themeName]!
    const explicitPatchIds = new Set(rawPatchTokens.map((t) => t.id))

    const emitThemeTokens = new Map<string, { token: IrToken; finalValue: ResolvedLeafValue }>()

    for (const patchToken of rawPatchTokens) {
      const overlayTok = overlayNodes.get(patchToken.id) ?? patchToken
      const { finalValue } = resolveIrChain(overlayTok, overlayNodes)
      emitThemeTokens.set(overlayTok.id, { token: overlayTok, finalValue })
    }

    // N03: propagate sys changes to dependent sys tokens across all refLayer modes so
    // subtree-scoped `[data-theme]` selectors and runtime `themeVars(resolved, theme)` always
    // observe the effective overridden values without inheriting stale :root substitutions.
    for (const sysTok of sysTokens) {
      if (sysTok.value.kind !== 'alias' || explicitPatchIds.has(sysTok.id)) continue
      const overlayTok = overlayNodes.get(sysTok.id)
      if (!overlayTok) continue
      const overlayFinal = resolveIrChain(overlayTok, overlayNodes).finalValue
      const baseFinal = baseChains.get(sysTok.id)!.finalValue
      if (sameResolvedValue(baseFinal, overlayFinal)) continue
      emitThemeTokens.set(overlayTok.id, { token: overlayTok, finalValue: overlayFinal })
    }

    const emittedThemeIds = new Set<string>(emittedBaseIds)
    for (const id of emitThemeTokens.keys()) emittedThemeIds.add(id)

    const list: ResolvedToken[] = []
    const sortedThemeEntries = [...emitThemeTokens.values()].sort((a, b) =>
      compareCanonicalId(a.token.id, b.token.id),
    )
    for (const { token, finalValue } of sortedThemeEntries) {
      const direct = directTargetOf(token, overlayNodes, emittedThemeIds)
      materialize(token.id, token.path, token.type, finalValue, direct?.target, direct?.targetValue, list, false)
    }
    defineOwnProp(themesOut, themeName, Object.freeze(list))
  }

  const depBuckets = new Map<CssVarName, Set<CssVarName>>()
  const addDependentEdge = (targetVar: CssVarName, depVar: CssVarName): void => {
    if (targetVar === depVar) return
    let bucket = depBuckets.get(targetVar)
    if (bucket === undefined) {
      bucket = new Set<CssVarName>()
      depBuckets.set(targetVar, bucket)
    }
    bucket.add(depVar)
  }

  for (const id of analysis.base.order) {
    if (!emittedBaseIds.has(id)) continue
    const token = baseNodes.get(id)
    if (!token || token.value.kind !== 'alias') continue
    const { chain, finalValue } = resolveIrChain(token, baseNodes)
    const target = chain.find((node) => emittedBaseIds.has(node.id))
    if (!target) continue
    if (typeof finalValue === 'object' && finalValue !== null) {
      const names = formatTextVarNames(token.path, opts)
      const targetNames = formatTextVarNames(target.path, opts)
      addDependentEdge(targetNames.size, names.size)
      if (finalValue.lineHeight !== undefined) {
        const targetFinal = resolveIrChain(target, baseNodes).finalValue
        if (typeof targetFinal === 'object' && targetFinal !== null && targetFinal.lineHeight !== undefined) {
          addDependentEdge(targetNames.lineHeight, names.lineHeight)
        }
      }
    } else {
      addDependentEdge(formatVarName(target.path, opts), formatVarName(token.path, opts))
    }
  }

  const dependentsOut: Record<string, readonly CssVarName[]> = {}
  for (const targetVar of [...depBuckets.keys()].sort(compareCodeUnit)) {
    const sortedDeps = [...depBuckets.get(targetVar)!].sort(compareCodeUnit)
    defineOwnProp(dependentsOut, targetVar, Object.freeze(sortedDeps))
  }
  Object.freeze(dependentsOut)

  if (aliasRule) {
    for (const token of sysTokens) {
      const alias = aliasRule(token.path)
      if (alias !== null) {
        const target = formatVarName(token.path, opts)
        if (alias === target) {
          throw new ThemeplyError(
            'NAME_COLLISION',
            `CSS alias "${alias}" for "${token.path.join('.')}" cannot target itself`,
            { path: token.path },
          )
        }
        claim(alias, token.path, `alias:${token.id}`)
        aliases.push(Object.freeze({ alias, target }))
        defineOwnProp(vars, alias, `var(${target})`)
      }
    }
  }

  return Object.freeze({
    tokens: Object.freeze([...refResolved, ...sysResolved]),
    themes: Object.freeze(themesOut),
    aliases: Object.freeze(aliases),
    breakpoints: Object.freeze(breakpoints),
    vars: Object.freeze(vars),
    schemes,
    dependents: dependentsOut as Readonly<Record<CssVarName, readonly CssVarName[]>>,
  }) as ResolvedTheme<TTheme>
}

/**
 * Collapses all Token reference chains of a theme definition, validates values, applies the
 * naming engine once, and returns a deeply frozen {@link ResolvedTheme}.
 */
export function resolveTheme<TTheme extends string = string>(
  def: ThemeDefinition<SysTreeInput, TTheme>,
  opts: ResolveOptions = {},
): ResolvedTheme<TTheme> {
  const doc = irFromDefinition(def, { kind: 'dsl' })
  const analysis = analyzeDocument(doc)
  return resolveDocument(doc, analysis, opts)
}
