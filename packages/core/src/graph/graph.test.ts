import { describe, expect, test } from 'vitest'

import { defineTheme, defineTokens } from '../define'
import { GRAPH_MAX_DEPTH, buildGraph, graphHasBlockingIssue } from './build'
import { irDocument, irToken } from '../model/build'
import { canonicalId } from '../model/ir'
import { resolveTheme } from '../resolve'
import { serializeThemeCss } from '../serialize'
import type { IrToken } from '../model/ir'

function literal(path: readonly string[], value: string): IrToken {
  return irToken({
    path,
    type: 'color',
    value: { kind: 'literal', type: 'color', value },
    source: { kind: 'dsl' },
  })
}

function alias(path: readonly string[], ref: readonly string[]): IrToken {
  return irToken({
    path,
    type: 'color',
    value: { kind: 'alias', ref },
    source: { kind: 'dsl' },
  })
}

describe('reference graph (P1.3)', () => {
  test('topological order is canonical identity, not insertion order', () => {
    const later = literal(['color', 'z'], '#000')
    const earlier = literal(['color', 'a'], '#fff')
    const graph = buildGraph(
      irDocument({
        tokens: [later, earlier],
        sysIds: [later.id, earlier.id],
      }),
    )
    expect(graph.order).toEqual([canonicalId(['color', 'a']), canonicalId(['color', 'z'])])
    expect(graph.issues).toEqual([])
  })

  test('alias cycle is reported with both node ids', () => {
    const a = alias(['color', 'a'], ['color', 'b'])
    const b = alias(['color', 'b'], ['color', 'a'])
    const graph = buildGraph(irDocument({ tokens: [a, b], sysIds: [a.id, b.id] }))
    const cycle = graph.issues.find((issue) => issue.code === 'CYCLE')
    expect(cycle?.code).toBe('CYCLE')
    if (cycle?.code === 'CYCLE') {
      expect([...cycle.nodes].sort()).toEqual([a.id, b.id])
    }
  })

  test('missing alias target is MISSING_REF, not a hang', () => {
    const token = alias(['color', 'a'], ['color', 'missing'])
    const graph = buildGraph(irDocument({ tokens: [token], sysIds: [token.id] }))
    expect(graph.issues).toContainEqual({
      code: 'MISSING_REF',
      from: token.id,
      ref: ['color', 'missing'],
    })
  })

  test('adversarial long unique chain hits DEPTH policy and terminates', () => {
    const tokens: IrToken[] = [literal(['color', 'leaf'], '#000')]
    for (let i = 0; i < GRAPH_MAX_DEPTH + 2; i++) {
      tokens.push(alias(['color', `n${i}`], i === 0 ? ['color', 'leaf'] : ['color', `n${i - 1}`]))
    }
    const graph = buildGraph(
      irDocument({
        tokens,
        sysIds: tokens.map((t) => t.id),
      }),
    )
    expect(graph.issues.some((issue) => issue.code === 'DEPTH')).toBe(true)
  })

  test('resolveTheme permutation of sibling keys yields identical CSS', () => {
    const bgFirst = defineTheme({
      base: { color: { bg: { page: '#fff' }, action: { primary: '#f00' } }, space: { 4: '1rem' } },
    })
    const actionFirst = defineTheme({
      base: { color: { action: { primary: '#f00' }, bg: { page: '#fff' } }, space: { 4: '1rem' } },
    })
    expect(serializeThemeCss(resolveTheme(actionFirst))).toBe(serializeThemeCss(resolveTheme(bgFirst)))
  })

  test('palette insertion order does not change resolved CSS', () => {
    const forestFirst = defineTokens('color', { forest: { 600: '#060' }, ink: { 900: '#111' } })
    const inkFirst = defineTokens('color', { ink: { 900: '#111' }, forest: { 600: '#060' } })
    const a = defineTheme({
      base: { color: { action: { primary: forestFirst.forest[600] }, text: { body: forestFirst.ink[900] } } },
    })
    const b = defineTheme({
      base: { color: { text: { body: inkFirst.ink[900] }, action: { primary: inkFirst.forest[600] } } },
    })
    expect(serializeThemeCss(resolveTheme(a))).toBe(serializeThemeCss(resolveTheme(b)))
  })
})

describe('Phase 2 scoped graph regression locks (N02)', () => {
  test('base cycle is NOT hidden when dark theme overrides one member', () => {
    const a = alias(['color', 'a'], ['color', 'b'])
    const b = alias(['color', 'b'], ['color', 'a'])
    const darkA = literal(['color', 'a'], '#000')
    const graph = buildGraph(
      irDocument({
        tokens: [a, b],
        sysIds: [a.id, b.id],
        themes: { dark: [darkA] },
      }),
    )
    expect(graph.issues.some((i) => i.code === 'CYCLE')).toBe(true)
  })

  test('independent themes do NOT create a phantom cross-theme cycle', () => {
    const a = literal(['color', 'a'], '#fff')
    const b = literal(['color', 'b'], '#000')
    const graph = buildGraph(
      irDocument({
        tokens: [a, b],
        sysIds: [a.id, b.id],
        themes: {
          t1: [alias(['color', 'a'], ['color', 'b'])],
          t2: [alias(['color', 'b'], ['color', 'a'])],
        },
      }),
    )
    expect(graph.issues).toEqual([])
  })

  test('downstream node referencing a cycle is NOT reported as a cycle member (C -> A <-> B)', () => {
    const a = alias(['color', 'a'], ['color', 'b'])
    const b = alias(['color', 'b'], ['color', 'a'])
    const c = alias(['color', 'c'], ['color', 'a'])
    const graph = buildGraph(irDocument({ tokens: [a, b, c], sysIds: [a.id, b.id, c.id] }))
    const cycle = graph.issues.find((i) => i.code === 'CYCLE')
    expect(cycle?.code).toBe('CYCLE')
    if (cycle?.code === 'CYCLE') {
      expect([...cycle.nodes].sort()).toEqual([a.id, b.id])
    }
  })

  test('depth 256 succeeds and depth 257 fails with DEPTH', () => {
    const makeChain = (hops: number): IrToken[] => {
      const tokens: IrToken[] = [literal(['color', 'leaf'], '#000')]
      for (let i = 0; i < hops; i++) {
        tokens.push(alias(['color', `n${i}`], i === 0 ? ['color', 'leaf'] : ['color', `n${i - 1}`]))
      }
      return tokens
    }
    const okTokens = makeChain(GRAPH_MAX_DEPTH)
    const okGraph = buildGraph(irDocument({ tokens: okTokens, sysIds: okTokens.map((t) => t.id) }))
    expect(okGraph.issues).toEqual([])

    const badTokens = makeChain(GRAPH_MAX_DEPTH + 1)
    const badGraph = buildGraph(irDocument({ tokens: badTokens, sysIds: badTokens.map((t) => t.id) }))
    expect(badGraph.issues.some((i) => i.code === 'DEPTH')).toBe(true)
  })
})

describe('Phase 11 mutation hardening (MinIdHeap, Tarjan SCC, freezeIssue, adjacency)', () => {
  test('MinIdHeap orders many ready nodes and dependent releases deterministically regardless of insertion order', () => {
    const rootZ = literal(['color', 'z'], '#000')
    const a1 = literal(['color', 'a1'], '#111')
    const b1 = literal(['color', 'b1'], '#222')
    const c1 = literal(['color', 'c1'], '#333')
    const d1 = literal(['color', 'd1'], '#444')
    const e1 = literal(['color', 'e1'], '#555')
    const f1 = literal(['color', 'f1'], '#666')
    const g1 = alias(['color', 'a0'], ['color', 'z'])
    const h1 = alias(['color', 'm0'], ['color', 'a0'])

    const tokens = [h1, f1, e1, d1, c1, b1, a1, g1, rootZ]
    const graph = buildGraph(irDocument({ tokens, sysIds: tokens.map((t) => t.id) }))

    expect(graph.issues).toEqual([])
    expect(graphHasBlockingIssue(graph)).toBe(false)
    expect(graph.order).toEqual([
      a1.id,
      b1.id,
      c1.id,
      d1.id,
      e1.id,
      f1.id,
      rootZ.id,
      g1.id,
      h1.id,
    ])
  })

  test('Tarjan SCC isolates a self-loop from downstream alias dependents and freezes CYCLE issue', () => {
    const self = alias(['color', 'a'], ['color', 'a'])
    const tail = alias(['color', 'tail'], ['color', 'a'])
    const graph = buildGraph(irDocument({ tokens: [tail, self], sysIds: [tail.id, self.id] }))

    expect(graphHasBlockingIssue(graph)).toBe(true)
    const cycles = graph.issues.filter((i) => i.code === 'CYCLE')
    expect(cycles).toHaveLength(1)
    const cycle = cycles[0]!
    if (cycle.code === 'CYCLE') {
      expect(cycle.nodes).toEqual([self.id])
      expect(cycle.paths).toEqual([['color', 'a']])
      expect(Object.isFrozen(cycle)).toBe(true)
      expect(Object.isFrozen(cycle.nodes)).toBe(true)
      expect(Object.isFrozen(cycle.paths)).toBe(true)
      expect(Object.isFrozen(cycle.paths[0])).toBe(true)
    }
  })

  test('Tarjan SCC reports multiple disjoint cycles sorted by first canonical id without including leads', () => {
    const z1 = alias(['color', 'z1'], ['color', 'z2'])
    const z2 = alias(['color', 'z2'], ['color', 'z1'])
    const lead = alias(['color', 'm'], ['color', 'z1'])
    const a3 = alias(['color', 'a3'], ['color', 'a1'])
    const a2 = alias(['color', 'a2'], ['color', 'a3'])
    const a1 = alias(['color', 'a1'], ['color', 'a2'])
    const tokens = [z1, z2, lead, a3, a2, a1]

    const graph = buildGraph(irDocument({ tokens, sysIds: tokens.map((t) => t.id) }))
    const cycles = graph.issues.filter((i) => i.code === 'CYCLE')
    expect(cycles).toHaveLength(2)
    expect(cycles[0]).toEqual({
      code: 'CYCLE',
      nodes: [a1.id, a2.id, a3.id],
      paths: [
        ['color', 'a1'],
        ['color', 'a2'],
        ['color', 'a3'],
      ],
    })
    expect(cycles[1]).toEqual({
      code: 'CYCLE',
      nodes: [z1.id, z2.id],
      paths: [
        ['color', 'z1'],
        ['color', 'z2'],
      ],
    })
  })

  test('MISSING_REF issue is frozen and multi-dependent adjacency lists are deterministically sorted', () => {
    const missing = alias(['color', 'bad'], ['color', 'missing'])
    const baseTok = literal(['color', 'base'], '#000')
    const depZ = alias(['color', 'z'], ['color', 'base'])
    const depA = alias(['color', 'a'], ['color', 'base'])
    const depM = alias(['color', 'm'], ['color', 'base'])
    const tokens = [depZ, missing, baseTok, depM, depA]

    const graph = buildGraph(irDocument({ tokens, sysIds: tokens.map((t) => t.id) }))
    expect(graphHasBlockingIssue(graph)).toBe(true)
    const missingIssue = graph.issues.find((i) => i.code === 'MISSING_REF')
    expect(missingIssue).toBeDefined()
    if (missingIssue?.code === 'MISSING_REF') {
      expect(missingIssue.from).toBe(missing.id)
      expect(missingIssue.ref).toEqual(['color', 'missing'])
      expect(Object.isFrozen(missingIssue)).toBe(true)
      expect(Object.isFrozen(missingIssue.ref)).toBe(true)
    }
    const baseAdj = graph.adjacency.get(baseTok.id)
    expect(baseAdj).toEqual([depA.id, depM.id, depZ.id])
    expect(Object.isFrozen(baseAdj)).toBe(true)
    expect(graph.adjacency.get(depZ.id)).toEqual([])
    expect(Object.isFrozen(graph.adjacency.get(depZ.id))).toBe(true)
  })
})
