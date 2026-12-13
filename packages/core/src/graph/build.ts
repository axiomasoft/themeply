import { compareCodeUnit } from '../internal/collections'
import { canonicalId } from '../model/ir'
import type { IrDocument, IrPath, IrToken } from '../model/ir'

/** Alias depth bound: a chain longer than this is treated as a policy failure, not a hang. */
export const GRAPH_MAX_DEPTH = 256

const EMPTY_IDS: readonly string[] = Object.freeze([])

export type GraphEdgeKind = 'alias'

export interface GraphEdge {
  readonly from: string
  readonly to: string
  readonly kind: GraphEdgeKind
}

export type GraphIssue =
  | { readonly code: 'CYCLE'; readonly nodes: readonly string[]; readonly paths: readonly IrPath[] }
  | { readonly code: 'MISSING_REF'; readonly from: string; readonly ref: IrPath }
  | { readonly code: 'DEPTH'; readonly from: string; readonly depth: number }

export interface IrGraph {
  readonly nodes: ReadonlyMap<string, IrToken>
  readonly edges: readonly GraphEdge[]
  readonly adjacency: ReadonlyMap<string, readonly string[]>
  readonly issues: readonly GraphIssue[]
  /** Canonical ids in deterministic topological order (identity tie-break). */
  readonly order: readonly string[]
}

export interface DocumentAnalysis {
  readonly base: IrGraph
  readonly themes: ReadonlyMap<string, IrGraph>
  readonly issues: readonly GraphIssue[]
}

export function compareCanonicalId(a: string, b: string): number {
  return compareCodeUnit(a, b)
}

export function comparePath(a: IrPath, b: IrPath): number {
  return compareCanonicalId(canonicalId(a), canonicalId(b))
}

/** Binary min-heap of canonical IDs for O(log V) topological extraction. */
class MinIdHeap {
  private readonly items: string[] = []

  get size(): number {
    return this.items.length
  }

  push(id: string): void {
    const items = this.items
    items.push(id)
    let idx = items.length - 1
    while (idx > 0) {
      const parent = (idx - 1) >> 1
      if (compareCanonicalId(items[idx]!, items[parent]!) >= 0) break
      const tmp = items[parent]!
      items[parent] = items[idx]!
      items[idx] = tmp
      idx = parent
    }
  }

  pop(): string | undefined {
    const items = this.items
    if (items.length === 0) return undefined
    const top = items[0]!
    const last = items.pop()!
    if (items.length > 0) {
      items[0] = last
      let idx = 0
      const len = items.length
      while (true) {
        const left = idx * 2 + 1
        const right = left + 1
        let smallest = idx
        if (left < len && compareCanonicalId(items[left]!, items[smallest]!) < 0) {
          smallest = left
        }
        if (right < len && compareCanonicalId(items[right]!, items[smallest]!) < 0) {
          smallest = right
        }
        if (smallest === idx) break
        const tmp = items[idx]!
        items[idx] = items[smallest]!
        items[smallest] = tmp
        idx = smallest
      }
    }
    return top
  }
}

/**
 * Finds genuine cycle members via iterative Tarjan SCC over the alias edges among
 * non-topologically-ordered nodes. Downstream nodes that merely depend on a cycle
 * have SCC size 1 (without self-loop) and are excluded.
 */
function findCycleSccs(
  leftoverIds: readonly string[],
  aliasTargetOf: ReadonlyMap<string, string>,
): string[][] {
  const leftoverSet = new Set(leftoverIds)
  let indexCounter = 0
  const indices = new Map<string, number>()
  const lowlink = new Map<string, number>()
  const onStack = new Set<string>()
  const tarjanStack: string[] = []
  const sccs: string[][] = []

  for (const start of leftoverIds) {
    if (indices.has(start)) continue

    interface Frame {
      id: string
      visitedTarget: boolean
      descended: boolean
    }
    const callStack: Frame[] = [{ id: start, visitedTarget: false, descended: false }]

    while (callStack.length > 0) {
      const frame = callStack[callStack.length - 1]!
      const v = frame.id

      if (!frame.visitedTarget) {
        indices.set(v, indexCounter)
        lowlink.set(v, indexCounter)
        indexCounter++
        tarjanStack.push(v)
        onStack.add(v)
        frame.visitedTarget = true

        const w = aliasTargetOf.get(v)
        if (w !== undefined && leftoverSet.has(w)) {
          if (!indices.has(w)) {
            frame.descended = true
            callStack.push({ id: w, visitedTarget: false, descended: false })
            continue
          }
          if (onStack.has(w)) {
            lowlink.set(v, Math.min(lowlink.get(v)!, indices.get(w)!))
          }
        }
      } else if (frame.descended) {
        const w = aliasTargetOf.get(v)
        if (w !== undefined && lowlink.has(w)) {
          lowlink.set(v, Math.min(lowlink.get(v)!, lowlink.get(w)!))
        }
      }

      callStack.pop()

      if (lowlink.get(v) === indices.get(v)) {
        const component: string[] = []
        while (tarjanStack.length > 0) {
          const member = tarjanStack.pop()!
          onStack.delete(member)
          component.push(member)
          if (member === v) break
        }
        const isSelfLoop = component.length === 1 && aliasTargetOf.get(component[0]!) === component[0]
        if (component.length > 1 || isSelfLoop) {
          component.sort(compareCanonicalId)
          sccs.push(component)
        }
      }
    }
  }

  sccs.sort((a, b) => compareCanonicalId(a[0]!, b[0]!))
  return sccs
}

function freezeIssue(issue: GraphIssue): GraphIssue {
  if (issue.code === 'CYCLE') {
    return Object.freeze({
      code: 'CYCLE',
      nodes: Object.freeze([...issue.nodes]),
      paths: Object.freeze(issue.paths.map((p) => Object.freeze([...p]))),
    })
  }
  if (issue.code === 'MISSING_REF') {
    return Object.freeze({
      code: 'MISSING_REF',
      from: issue.from,
      ref: Object.freeze([...issue.ref]),
    })
  }
  return Object.freeze({ ...issue })
}

function freezeReadonlyMap<K, V>(map: Map<K, V>): ReadonlyMap<K, V> {
  const view: ReadonlyMap<K, V> = {
    get size() {
      return map.size
    },
    has(key: K) {
      return map.has(key)
    },
    get(key: K) {
      return map.get(key)
    },
    forEach(cb: (value: V, key: K, map: ReadonlyMap<K, V>) => void, thisArg?: unknown) {
      map.forEach((v, k) => cb.call(thisArg, v, k, view))
    },
    entries() {
      return map.entries()
    },
    keys() {
      return map.keys()
    },
    values() {
      return map.values()
    },
    [Symbol.iterator]() {
      return map[Symbol.iterator]()
    },
  }
  return Object.freeze(view)
}

function buildScopeGraph(nodes: Map<string, IrToken>): IrGraph {
  const sortedIds = [...nodes.keys()].sort(compareCanonicalId)
  const edges: GraphEdge[] = []
  const issues: GraphIssue[] = []
  const outgoing = new Map<string, string[]>()
  const indegree = new Map<string, number>()
  const aliasTargetOf = new Map<string, string>()

  for (const id of sortedIds) {
    const token = nodes.get(id)!
    if (token.value.kind !== 'alias') continue
    const to = canonicalId(token.value.ref)
    if (!nodes.has(to)) {
      issues.push(freezeIssue({ code: 'MISSING_REF', from: token.id, ref: token.value.ref }))
      continue
    }
    aliasTargetOf.set(token.id, to)
    edges.push(Object.freeze({ from: token.id, to, kind: 'alias' }))
    let dependents = outgoing.get(to)
    if (dependents === undefined) {
      dependents = []
      outgoing.set(to, dependents)
    }
    dependents.push(token.id)
    indegree.set(token.id, 1)
  }

  for (const list of outgoing.values()) {
    list.sort(compareCanonicalId)
  }

  const ready = new MinIdHeap()
  for (const id of sortedIds) {
    if ((indegree.get(id) ?? 0) === 0) ready.push(id)
  }

  const order: string[] = []
  const orderedSet = new Set<string>()
  const remaining = new Map(indegree)

  while (ready.size > 0) {
    const id = ready.pop()!
    order.push(id)
    orderedSet.add(id)
    for (const next of outgoing.get(id) ?? EMPTY_IDS) {
      const nextDeg = (remaining.get(next) ?? 1) - 1
      remaining.set(next, nextDeg)
      if (nextDeg === 0) ready.push(next)
    }
  }

  if (order.length !== nodes.size) {
    const leftover = sortedIds.filter((id) => !orderedSet.has(id))
    const sccs = findCycleSccs(leftover, aliasTargetOf)
    if (sccs.length > 0) {
      for (const component of sccs) {
        const paths = component.map((id) => nodes.get(id)?.path ?? [])
        issues.push(freezeIssue({ code: 'CYCLE', nodes: component, paths }))
      }
    } else if (leftover.length > 0) {
      const paths = leftover.map((id) => nodes.get(id)?.path ?? [])
      issues.push(freezeIssue({ code: 'CYCLE', nodes: leftover, paths }))
    }
  }

  for (const id of sortedIds) {
    const token = nodes.get(id)!
    if (token.value.kind !== 'alias') continue
    let depth = 0
    let current: IrToken | undefined = token
    const seen = new Set<string>()
    while (current?.value.kind === 'alias') {
      depth += 1
      if (depth > GRAPH_MAX_DEPTH) {
        issues.push(freezeIssue({ code: 'DEPTH', from: token.id, depth }))
        break
      }
      if (seen.has(current.id)) break
      seen.add(current.id)
      current = nodes.get(canonicalId(current.value.ref))
    }
  }

  const adjacency = new Map<string, readonly string[]>()
  for (const id of sortedIds) {
    const list = outgoing.get(id)
    adjacency.set(id, list !== undefined ? Object.freeze([...list]) : EMPTY_IDS)
  }

  return Object.freeze({
    nodes: freezeReadonlyMap(new Map(sortedIds.map((id) => [id, nodes.get(id)!]))),
    edges: Object.freeze(edges),
    adjacency: freezeReadonlyMap(adjacency),
    issues: Object.freeze(issues),
    order: Object.freeze(order),
  })
}

function issueKey(issue: GraphIssue): string {
  return JSON.stringify(issue)
}

/**
 * Analyzes the base graph and each independent theme overlay graph (base + that theme's patch
 * and theme-local refs). Themes never overwrite each other and never mask base graph defects.
 */
export function analyzeDocument(doc: IrDocument): DocumentAnalysis {
  const baseNodes = new Map<string, IrToken>(doc.tokens.map((token) => [token.id, token]))
  const base = buildScopeGraph(baseNodes)

  const themeGraphs = new Map<string, IrGraph>()
  const combinedIssues: GraphIssue[] = [...base.issues]
  const seenIssueKeys = new Set<string>(base.issues.map(issueKey))

  for (const themeName of Object.getOwnPropertyNames(doc.themes).sort(compareCodeUnit)) {
    const overlay = new Map<string, IrToken>(baseNodes)
    for (const refTok of doc.themeRefs?.[themeName] ?? []) {
      if (!overlay.has(refTok.id)) overlay.set(refTok.id, refTok)
    }
    for (const patchTok of doc.themes[themeName]!) {
      overlay.set(patchTok.id, patchTok)
    }
    const themeGraph = buildScopeGraph(overlay)
    themeGraphs.set(themeName, themeGraph)
    for (const issue of themeGraph.issues) {
      const k = issueKey(issue)
      if (!seenIssueKeys.has(k)) {
        seenIssueKeys.add(k)
        combinedIssues.push(issue)
      }
    }
  }

  return Object.freeze({
    base,
    themes: freezeReadonlyMap(themeGraphs),
    issues: Object.freeze(combinedIssues),
  })
}

/**
 * Build canonical base graph and aggregate scoped issues across base and theme overlays.
 */
export function buildGraph(doc: IrDocument): IrGraph {
  const analysis = analyzeDocument(doc)
  return Object.freeze({
    nodes: analysis.base.nodes,
    edges: analysis.base.edges,
    adjacency: analysis.base.adjacency,
    issues: analysis.issues,
    order: analysis.base.order,
  })
}

export function graphHasBlockingIssue(graph: IrGraph): boolean {
  return graph.issues.some(
    (issue) => issue.code === 'CYCLE' || issue.code === 'DEPTH' || issue.code === 'MISSING_REF',
  )
}
