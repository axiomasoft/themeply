import { describe, expect, test } from 'vitest'
import { defineTheme, defineTokens } from './define'
import { GRAPH_MAX_DEPTH, analyzeDocument } from './graph/build'
import { irDocument, irToken } from './model/build'
import { resolveDocument, resolveTheme, throwGraphFailure } from './resolve'
import { serializeThemeCss } from './serialize'
import { ThemeplyError } from './errors'
import { TOKEN_BRAND } from './types'
import type { ThemeDefinition, Token, TokenType } from './types'

/**
 * Общий образец темы из Code Guidance P1.2/P1.4 (продолжение примера define):
 * палитра forest.600 + sys с ref-ссылкой, dimension, композитным text и патчем dark.
 */
function sampleTheme() {
  const palette = defineTokens('color', { forest: { 600: 'oklch(0.55 0.13 155)' } })
  return defineTheme({
    base: {
      color: { bg: { page: 'oklch(0.99 0 0)' }, action: { primary: palette.forest[600] } },
      space: { 4: '1rem' },
      text: { '2xl': { size: '1.5rem', lineHeight: 1.33 } },
    },
    themes: { dark: { color: { bg: { page: 'oklch(0.15 0 0)' } } } },
  })
}

describe('dimension and text theme isolation', () => {
  test.each(['radius', 'breakpoint'] as const)('%s references still require units', (group) => {
    const numeric = defineTokens(group, { bad: 4 })
    const def = defineTheme({ base: { [group]: { use: numeric.bad } } })
    expect(() => resolveTheme(def)).toThrow(/must be a string with units/)
  })

  test('theme text overrides cannot overwrite the base size or line height', () => {
    const def = defineTheme({
      base: { text: { body: { size: '1rem', lineHeight: 1.5 } } },
      themes: { dark: { text: { body: { size: '2rem', lineHeight: 2 } } } },
    })
    const resolved = resolveTheme(def)
    expect(resolved.vars['--text-body']).toBe('1rem')
    expect(resolved.vars['--text-body--line-height']).toBe('1.5')
    expect(resolved.themes.dark.map(({ value }) => value)).toEqual(['2rem', '2'])
  })
})

describe('resolveTheme — пример вход→выход (P1.4 Code Guidance)', () => {
  test('refLayer referenced: порядок токенов, var-chain, companion, тема', () => {
    const r = resolveTheme(sampleTheme(), { refLayer: 'referenced' })

    // ref-токен идёт первым, затем sys в каноническом identity-порядке (P1.3).
    expect(r.tokens.map((t) => t.varName)).toEqual([
      '--color-forest-600',
      '--color-action-primary',
      '--color-bg-page',
      '--spacing-4',
      '--text-2xl',
      '--text-2xl--line-height',
    ])

    // цель ссылки эмитится как самостоятельная переменная со своим значением
    expect(r.tokens[0]).toEqual({
      path: ['color', 'forest', '600'],
      varName: '--color-forest-600',
      type: 'color',
      value: 'oklch(0.55 0.13 155)',
    })
    // sys-ссылка: value схлопнут до финального, ref указывает на непосредственную цель
    expect(r.tokens[1]).toEqual({
      path: ['color', 'action', 'primary'],
      varName: '--color-action-primary',
      type: 'color',
      value: 'oklch(0.55 0.13 155)',
      ref: '--color-forest-600',
    })
    // text-композит: size + double-dash companion line-height (число → строка)
    expect(r.tokens[4]).toMatchObject({ varName: '--text-2xl', value: '1.5rem' })
    expect(r.tokens[5]).toMatchObject({ varName: '--text-2xl--line-height', value: '1.33' })

    // var-chain уходит в vars (паритет build/runtime по построению)
    expect(r.vars['--color-action-primary']).toBe('var(--color-forest-600)')
    expect(r.vars['--color-forest-600']).toBe('oklch(0.55 0.13 155)')

    // блок темы содержит только патченную переменную, финальным значением
    expect(r.themes.dark).toEqual([
      {
        path: ['color', 'bg', 'page'],
        varName: '--color-bg-page',
        type: 'color',
        value: 'oklch(0.15 0 0)',
      },
    ])

    // schemes проброшены из defineTheme (конвенция dark → 'dark')
    expect(r.schemes).toEqual({ dark: 'dark' })
  })

  test('refLayer inline: ссылка инлайнится, ref-переменная не эмитится', () => {
    const r = resolveTheme(sampleTheme(), { refLayer: 'inline' })
    expect(r.vars['--color-action-primary']).toBe('oklch(0.55 0.13 155)')
    expect(r.vars['--color-forest-600']).toBeUndefined()
    expect(r.tokens.map((t) => t.varName)).not.toContain('--color-forest-600')
    // ResolvedToken.ref в inline не проставляется
    expect(r.tokens.find((t) => t.varName === '--color-action-primary')?.ref).toBeUndefined()
  })
})

describe('resolveTheme — refLayer referenced vs all на цепочке из 2 звеньев', () => {
  function chained() {
    const base = defineTokens('color', { neutral: { 900: '#111' } })
    const mid = defineTokens('color', { ink: { strong: base.neutral[900] } })
    // sys.color.text.body → ink.strong → neutral.900 → '#111'
    return defineTheme({ base: { color: { text: { body: mid.ink.strong } } } })
  }

  test("referenced: только непосредственная цель — переменная, глубже цепочка схлопнута", () => {
    const r = resolveTheme(chained(), { refLayer: 'referenced' })
    expect(r.vars['--color-ink-strong']).toBe('#111') // ink.strong схлопнут (neutral не эмитится)
    expect(r.vars['--color-neutral-900']).toBeUndefined()
    expect(r.vars['--color-text-body']).toBe('var(--color-ink-strong)')
  })

  test('all: каждое звено цепочки — своя переменная, var-chain сохранён целиком', () => {
    const r = resolveTheme(chained(), { refLayer: 'all' })
    expect(r.vars['--color-ink-strong']).toBe('var(--color-neutral-900)')
    expect(r.vars['--color-neutral-900']).toBe('#111')
    expect(r.vars['--color-text-body']).toBe('var(--color-ink-strong)')
    // порядок: ref-звенья в порядке цепочки, затем sys
    expect(r.tokens.map((t) => t.varName)).toEqual([
      '--color-ink-strong',
      '--color-neutral-900',
      '--color-text-body',
    ])
  })
})

describe('resolveTheme — циклы', () => {
  /** Собирает мутабельный «сырой» Token (публичный API цикл создать не даёт — все Token заморожены). */
  function rawToken(path: string[]): { [TOKEN_BRAND]: true; type: TokenType; path: string[]; value: unknown } {
    return { [TOKEN_BRAND]: true, type: 'color', path, value: null }
  }
  function defWith(sysColor: Record<string, unknown>): ThemeDefinition {
    return { sys: { color: sysColor }, themes: {}, schemes: {} } as unknown as ThemeDefinition
  }

  test('цикл из 2 звеньев печатает всю цепочку путей', () => {
    const a = rawToken(['color', 'a'])
    const b = rawToken(['color', 'b'])
    a.value = b
    b.value = a
    try {
      resolveTheme(defWith({ a: a as unknown as Token, b: b as unknown as Token }))
      throw new Error('ожидался ThemeplyError CYCLE')
    } catch (e) {
      expect(e).toBeInstanceOf(ThemeplyError)
      expect((e as ThemeplyError).code).toBe('CYCLE')
      expect((e as ThemeplyError).message).toBe('Circular token reference: color.a → color.b → color.a')
    }
  })

  test('цикл из 3 звеньев', () => {
    const a = rawToken(['color', 'a'])
    const b = rawToken(['color', 'b'])
    const c = rawToken(['color', 'c'])
    a.value = b
    b.value = c
    c.value = a
    expect(() =>
      resolveTheme(defWith({ a: a as unknown as Token, b: b as unknown as Token, c: c as unknown as Token })),
    ).toThrow('Circular token reference: color.a → color.b → color.c → color.a')
  })
})

describe('resolveTheme — валидация значений', () => {
  test('BAD_VALUE: dimension-группа с голым числом', () => {
    const bad = defineTheme({ base: { space: { 4: 16 as unknown as string } } })
    try {
      resolveTheme(bad)
      throw new Error('ожидался ThemeplyError BAD_VALUE')
    } catch (e) {
      expect(e).toBeInstanceOf(ThemeplyError)
      expect((e as ThemeplyError).code).toBe('BAD_VALUE')
      expect((e as ThemeplyError).message).toContain("space.4")
    }
  })

  test('число в z/leading/fontWeight — валидно, сериализуется строкой', () => {
    const t = defineTheme({ base: { z: { modal: 1000 }, fontWeight: { bold: 700 } } })
    const r = resolveTheme(t)
    expect(r.vars['--z-modal']).toBe('1000')
    expect(r.vars['--font-weight-bold']).toBe('700')
  })
})

describe('resolveTheme — коллизии имён', () => {
  test('NAME_COLLISION: два пути дают одно имя переменной', () => {
    const t = defineTheme({ base: { color: { bgBase: '#fff', bg: { base: '#000' } } } })
    try {
      resolveTheme(t)
      throw new Error('ожидался ThemeplyError NAME_COLLISION')
    } catch (e) {
      expect(e).toBeInstanceOf(ThemeplyError)
      expect((e as ThemeplyError).code).toBe('NAME_COLLISION')
      expect((e as ThemeplyError).message).toContain('--color-bg-base')
      // оба конфликтующих пути присутствуют в сообщении
      expect((e as ThemeplyError).message).toContain('color.bgBase')
      expect((e as ThemeplyError).message).toContain('color.bg.base')
    }
  })
})

describe('resolveTheme — легаси-алиасы', () => {
  test('legacy-v0: color-роль даёт alias без префикса color- и var(target)', () => {
    const t = defineTheme({ base: { color: { primary: '#00f', bg: { page: '#fff' } } } })
    const r = resolveTheme(t, { aliases: 'legacy-v0' })
    expect(r.aliases).toContainEqual({ alias: '--primary', target: '--color-primary' })
    expect(r.aliases).toContainEqual({ alias: '--bg-page', target: '--color-bg-page' })
    expect(r.vars['--primary']).toBe('var(--color-primary)')
    expect(r.vars['--bg-page']).toBe('var(--color-bg-page)')
  })

  test('своя функция-правило вместо пресета', () => {
    const t = defineTheme({ base: { space: { 4: '1rem' } } })
    const r = resolveTheme(t, { aliases: (p) => (p[0] === 'space' ? ('--gap-' + p[1]) as `--${string}` : null) })
    expect(r.aliases).toContainEqual({ alias: '--gap-4', target: '--spacing-4' })
  })

  test('ref-палитра не алиасится (только базовые sys-токены)', () => {
    const palette = defineTokens('color', { forest: { 600: '#0a0' } })
    const t = defineTheme({ base: { color: { primary: palette.forest[600] } } })
    const r = resolveTheme(t, { aliases: 'legacy-v0' })
    // forest.600 — ref-цель, а не sys-роль: алиаса '--forest-600' быть не должно
    expect(r.aliases.map((a) => a.alias)).not.toContain('--forest-600')
    expect(r.aliases).toContainEqual({ alias: '--primary', target: '--color-primary' })
  })
})

describe('resolveTheme — breakpoints', () => {
  test('px парсится в число, не-px единица → px: null', () => {
    const t = defineTheme({ base: { breakpoint: { md: '768px', lg: '48rem' } } })
    const r = resolveTheme(t)
    expect(r.breakpoints).toEqual({
      md: { value: '768px', px: 768 },
      lg: { value: '48rem', px: null },
    })
    // breakpoint также эмитится обычной переменной
    expect(r.vars['--breakpoint-md']).toBe('768px')
  })
})

describe('resolveTheme — темы со ссылками', () => {
  test('патч темы может ссылаться на ref-Token; значение схлопывается инлайном', () => {
    const palette = defineTokens('color', { neutral: { 900: '#111' } })
    const theme = defineTheme({
      base: { color: { bg: { page: '#fff' } } },
      themes: { dark: { color: { bg: { page: palette.neutral[900] } } } },
    })
    const r = resolveTheme(theme)
    expect(r.themes.dark).toContainEqual({
      path: ['color', 'bg', 'page'],
      varName: '--color-bg-page',
      type: 'color',
      value: '#111',
    })
  })
})

describe('resolveTheme — детерминизм', () => {
  test('два вызова на одной теме дают идентичный результат', () => {
    const t = sampleTheme()
    expect(resolveTheme(t)).toEqual(resolveTheme(t))
  })
})

describe('resolveTheme — policy errors', () => {
  test('ref chain deeper than GRAPH_MAX_DEPTH throws CYCLE with depth message', () => {
    let ref: Token = defineTokens('color', { leaf: '#000' }).leaf
    for (let i = 0; i < GRAPH_MAX_DEPTH + 1; i++) {
      const palette = defineTokens('color', { [`n${i}`]: ref } as Record<string, Token>)
      ref = Object.values(palette)[0]!
    }
    const theme = defineTheme({ base: { color: { deep: ref } } })
    expect(() => resolveTheme(theme)).toThrow(/GRAPH_MAX_DEPTH/)
  })
})

describe('Phase 2 resolver regression locks (F04, F15, N03, dimensions)', () => {
  test('ResolvedTheme nested tokens, paths, aliases, and breakpoints are frozen (F04)', () => {
    const theme = defineTheme({
      base: {
        color: { bg: { page: '#fff' } },
        breakpoint: { md: '768px' },
      },
      themes: { dark: { color: { bg: { page: '#111' } } } },
    })
    const resolved = resolveTheme(theme, { aliases: 'legacy-v0' })
    expect(Object.isFrozen(resolved.tokens[0])).toBe(true)
    expect(Object.isFrozen(resolved.tokens[0]?.path)).toBe(true)
    expect(Object.isFrozen(resolved.themes.dark[0])).toBe(true)
    expect(Object.isFrozen(resolved.themes.dark[0]?.path)).toBe(true)
    expect(Object.isFrozen(resolved.aliases[0])).toBe(true)
    expect(Object.isFrozen(resolved.breakpoints.md)).toBe(true)
  })

  test('self-alias and lineHeight-companion collision throw NAME_COLLISION (F15)', () => {
    const theme = defineTheme({
      base: {
        color: { text: '#111' },
        text: { body: { size: '1rem', lineHeight: 1.5 } },
      },
    })
    expect(() =>
      resolveTheme(theme, {
        aliases: (path) => (path[0] === 'color' ? '--color-text' : null),
      }),
    ).toThrow(ThemeplyError)
    expect(() =>
      resolveTheme(theme, {
        aliases: (path) => (path[0] === 'text' ? '--text-body--line-height' : null),
      }),
    ).toThrow(ThemeplyError)
  })

  test('dependent sys token updates in dark mode when target sys token is overridden (N03)', () => {
    const baseSeed = defineTheme({
      base: {
        color: { bg: { page: '#fff' } },
        text: { body: { size: '1rem', lineHeight: 1.5 } },
      },
    })
    const theme = defineTheme({
      base: {
        color: {
          bg: { page: '#fff' },
          surface: baseSeed.sys.color.bg.page,
        },
        text: {
          body: { size: '1rem', lineHeight: 1.5 },
          caption: baseSeed.sys.text.body,
        },
      },
      themes: {
        dark: {
          color: {
            bg: { page: '#111' },
          },
          text: {
            body: { size: '1.125rem', lineHeight: 1.75 },
          },
        },
      },
    })

    // inline mode: dependent sys tokens + text companions re-emit updated values in dark override
    const inlineResolved = resolveTheme(theme, { refLayer: 'inline', aliases: 'legacy-v0' })
    const darkSurface = inlineResolved.themes.dark.find((t) => t.varName === '--color-surface')
    expect(darkSurface?.value).toBe('#111')
    const darkCaption = inlineResolved.themes.dark.find((t) => t.varName === '--text-caption')
    expect(darkCaption?.value).toBe('1.125rem')
    const darkCaptionLh = inlineResolved.themes.dark.find(
      (t) => t.varName === '--text-caption--line-height',
    )
    expect(darkCaptionLh?.value).toBe('1.75')
    expect(inlineResolved.aliases).toContainEqual({
      alias: '--surface',
      target: '--color-surface',
    })
    const css = serializeThemeCss(inlineResolved)
    const darkBlock = css.slice(css.indexOf('[data-theme="dark"]'))
    expect(darkBlock).toContain('--color-surface: #111;')
    expect(darkBlock).toContain('--text-caption: 1.125rem;')
    expect(darkBlock).toContain('--text-caption--line-height: 1.75;')

    // referenced / all modes: :root keeps var(--...) chains while themes.dark also propagates effective overrides
    for (const refLayer of ['referenced', 'all'] as const) {
      const refResolved = resolveTheme(theme, { refLayer })
      expect(refResolved.vars['--color-surface']).toBe('var(--color-bg-page)')
      expect(refResolved.vars['--text-caption']).toBe('var(--text-body)')
      expect(refResolved.vars['--text-caption--line-height']).toBe('var(--text-body--line-height)')
      expect(refResolved.themes.dark.find((t) => t.varName === '--color-surface')?.value).toBe('#111')
      expect(refResolved.themes.dark.find((t) => t.varName === '--text-caption')?.value).toBe('1.125rem')
      expect(
        refResolved.themes.dark.find((t) => t.varName === '--text-caption--line-height')?.value,
      ).toBe('1.75')
    }
  })

  test('tracking, custom dimension, and unitless text.size fail loudly with BAD_VALUE', () => {
    expect(() => resolveTheme(defineTheme({ base: { tracking: { tight: 2 as unknown as string } } }))).toThrow(
      ThemeplyError,
    )
    expect(() => resolveTheme(defineTheme({ base: { text: { body: { size: '16' } } } }))).toThrow(ThemeplyError)
  })

  test('theme-scoped cycles and missing reference throw descriptive ThemeplyError', () => {
    const loopA: Record<string, unknown> = { value: undefined }
    const loopB: Record<string, unknown> = { value: loopA }
    loopA.value = loopB
    Object.defineProperty(loopA, TOKEN_BRAND, { value: true })
    Object.defineProperty(loopB, TOKEN_BRAND, { value: true })
    Object.defineProperty(loopA, 'path', { value: ['color', 'a'] })
    Object.defineProperty(loopB, 'path', { value: ['color', 'b'] })
    Object.defineProperty(loopA, 'type', { value: 'color' satisfies TokenType })
    Object.defineProperty(loopB, 'type', { value: 'color' satisfies TokenType })

    const rawCycleDef = defineTheme({
      base: { color: { a: '#111111', b: '#222222' } },
      themes: {
        dark: {
          color: {
            a: loopA as unknown as Token,
            b: loopB as unknown as Token,
          },
        },
      },
    })
    expect(() => resolveTheme(rawCycleDef)).toThrow(ThemeplyError)
    const themeCycleIssue = {
      code: 'CYCLE' as const,
      nodes: ['color.a', 'color.b'],
      paths: [['color', 'a'], ['color', 'b']],
    }
    const darkGraphNodes = new Map([
      [
        'color.a',
        {
          id: 'color.a',
          path: ['color', 'a'],
          type: 'color' as const,
          value: { kind: 'alias' as const, ref: ['color', 'b'] },
          source: { kind: 'dsl' as const },
          metadata: {},
        },
      ],
      [
        'color.b',
        {
          id: 'color.b',
          path: ['color', 'b'],
          type: 'color' as const,
          value: { kind: 'alias' as const, ref: ['color', 'a'] },
          source: { kind: 'dsl' as const },
          metadata: {},
        },
      ],
    ])
    expect(() =>
      throwGraphFailure({
        base: { nodes: new Map(), adjacency: new Map(), edges: [], order: [], issues: [] },
        themes: new Map([
          ['dark', { nodes: darkGraphNodes, adjacency: new Map(), edges: [], order: [], issues: [themeCycleIssue] }],
        ]),
        issues: [themeCycleIssue],
      }),
    ).toThrow(ThemeplyError)
    expect(() =>
      throwGraphFailure({
        base: { nodes: new Map(), adjacency: new Map(), edges: [], order: [], issues: [] },
        themes: new Map(),
        issues: [{ code: 'MISSING_REF', from: 'color.a', ref: ['color', 'missing'] }],
      }),
    ).toThrow(ThemeplyError)
  })
})

describe('Phase 11 resolver mutation hardening', () => {
  function captureError(fn: () => unknown): ThemeplyError {
    try {
      fn()
    } catch (err) {
      expect(err).toBeInstanceOf(ThemeplyError)
      return err as ThemeplyError
    }
    throw new Error('Expected function to throw ThemeplyError')
  }

  test('sameResolvedValue propagates only actual text composite changes across N03 alias overrides', () => {
    const tBase = irToken({
      path: ['text', 'palBase'],
      type: 'text',
      value: { kind: 'composite', type: 'text', value: { size: '1rem', lineHeight: 1.5 } },
      source: { kind: 'dsl' },
    })
    const tAlias = irToken({
      path: ['text', 'alias'],
      type: 'text',
      value: { kind: 'alias', ref: ['text', 'palBase'] },
      source: { kind: 'dsl' },
    })
    const tPlain = irToken({
      path: ['text', 'palPlain'],
      type: 'text',
      value: { kind: 'composite', type: 'text', value: { size: '1rem' } },
      source: { kind: 'dsl' },
    })
    const tPlainAlias = irToken({
      path: ['text', 'plainAlias'],
      type: 'text',
      value: { kind: 'alias', ref: ['text', 'palPlain'] },
      source: { kind: 'dsl' },
    })
    const mkTextOverride = (path: readonly string[], size: string, lineHeight?: string | number) =>
      irToken({
        path,
        type: 'text',
        value: {
          kind: 'composite',
          type: 'text',
          value: lineHeight !== undefined ? { size, lineHeight } : { size },
        },
        source: { kind: 'dsl' },
      })

    const doc = irDocument({
      tokens: [tBase, tAlias, tPlain, tPlainAlias],
      sysIds: [tBase.id, tAlias.id, tPlain.id, tPlainAlias.id],
      themes: {
        sameStrLh: [
          mkTextOverride(['text', 'palBase'], '1rem', '1.5'),
          mkTextOverride(['text', 'palPlain'], '1rem'),
        ],
        diffLh: [
          mkTextOverride(['text', 'palBase'], '1rem', 1.6),
          mkTextOverride(['text', 'palPlain'], '1rem', 1.4),
        ],
        diffSize: [mkTextOverride(['text', 'palBase'], '1.25rem', 1.5)],
        removedLh: [mkTextOverride(['text', 'palBase'], '1rem')],
      },
    })
    const resolved = resolveDocument(doc, analyzeDocument(doc))

    expect(resolved.themes.sameStrLh?.map((t) => t.varName)).toEqual([
      '--text-pal-base',
      '--text-pal-base--line-height',
      '--text-pal-plain',
    ])
    expect(resolved.themes.diffLh?.map((t) => t.varName)).toEqual([
      '--text-alias',
      '--text-alias--line-height',
      '--text-pal-base',
      '--text-pal-base--line-height',
      '--text-pal-plain',
      '--text-pal-plain--line-height',
      '--text-plain-alias',
      '--text-plain-alias--line-height',
    ])
    expect(resolved.themes.diffSize?.some((t) => t.varName === '--text-alias')).toBe(true)
    expect(resolved.themes.removedLh?.some((t) => t.varName === '--text-alias')).toBe(true)
  })

  test('sameResolvedValue treats object-vs-scalar mismatch across theme overlay as changed', () => {
    const tBase = irToken({
      path: ['text', 'a'],
      type: 'text',
      value: { kind: 'composite', type: 'text', value: { size: '1rem' } },
      source: { kind: 'dsl' },
    })
    const tAlias = irToken({
      path: ['text', 'b'],
      type: 'text',
      value: { kind: 'alias', ref: ['text', 'a'] },
      source: { kind: 'dsl' },
    })
    const tOverride = irToken({
      path: ['text', 'a'],
      type: 'color',
      value: { kind: 'literal', type: 'color', value: '#111' },
      source: { kind: 'dsl' },
    })
    const doc = irDocument({
      tokens: [tBase, tAlias],
      sysIds: [tBase.id, tAlias.id],
      themes: { dark: [tOverride] },
    })
    const resolved = resolveDocument(doc, analyzeDocument(doc))
    expect(resolved.themes.dark?.some((t) => t.varName === '--text-b')).toBe(true)
  })

  test.each([
    ['space', '12'],
    ['space', ' 12 '],
    ['space', '-3.55'],
    ['space', '+1.25'],
    ['space', '.55'],
    ['space', '1e2'],
    ['space', '1e+12'],
    ['space', '1e-2'],
    ['space', 16],
  ] as const)('rejects non-zero bare numeric dimension %s=%s with BAD_VALUE', (group, rawVal) => {
    const err = captureError(() =>
      resolveTheme(defineTheme({ base: { [group]: { bad: rawVal } } } as never)),
    )
    expect(err.code).toBe('BAD_VALUE')
    expect(err.path).toEqual([group, 'bad'])
    expect(err.message).toContain(`Dimension token '${group}.bad' must be a string with units`)
  })

  test.each([
    '0',
    '0.0',
    '-0',
    '+0',
    '12px',
    '1.5rem',
    'calc(1rem + 2px)',
    'foo12',
    '1.a',
    '.a',
    '1ea',
    '1e+a',
    'auto',
    '   ',
  ])('accepts zero or non-bare-number dimension value "%s"', (rawVal) => {
    const resolved = resolveTheme(defineTheme({ base: { space: { ok: rawVal } } }))
    expect(resolved.vars['--spacing-ok']).toBe(rawVal)
  })

  test('rejects text composite size with bare number or non-string', () => {
    const err1 = captureError(() =>
      resolveTheme(defineTheme({ base: { text: { bad: { size: '12' } } } })),
    )
    expect(err1.code).toBe('BAD_VALUE')
    expect(err1.path).toEqual(['text', 'bad'])
    expect(err1.message).toBe("Text token 'text.bad' size must be a string with units")

    const badCompositeDoc = irDocument({
      tokens: [
        irToken({
          path: ['text', 'bad'],
          type: 'text',
          value: { kind: 'composite', type: 'text', value: { size: 12 as unknown as string } },
          source: { kind: 'dsl' },
        }),
      ],
      sysIds: ['["text","bad"]'],
    })
    const err2 = captureError(() => resolveDocument(badCompositeDoc, analyzeDocument(badCompositeDoc)))
    expect(err2.code).toBe('BAD_VALUE')
    expect(err2.message).toBe("Text token 'text.bad' size must be a string with units")
  })

  test('throwGraphFailure handles DEPTH, MISSING_REF, theme-overlay CYCLE, and fallback CYCLE messages', () => {
    const depthErr = captureError(() =>
      throwGraphFailure({
        base: { nodes: new Map(), adjacency: new Map(), edges: [], order: [], issues: [] },
        themes: new Map(),
        issues: [{ code: 'DEPTH', from: 'color.loop', depth: GRAPH_MAX_DEPTH + 1 }],
      }),
    )
    expect(depthErr.code).toBe('CYCLE')
    expect(depthErr.message).toContain(`GRAPH_MAX_DEPTH (${GRAPH_MAX_DEPTH})`)

    const mTok = irToken({
      path: ['color', 'a'],
      type: 'color',
      value: { kind: 'alias', ref: ['color', 'missing'] },
      source: { kind: 'dsl' },
    })
    const mDoc = irDocument({ tokens: [mTok], sysIds: [mTok.id] })
    const missingErr = captureError(() => resolveDocument(mDoc, analyzeDocument(mDoc)))
    expect(missingErr.code).toBe('UNKNOWN_PATH')
    expect(missingErr.message).toBe('Missing token reference: color.missing')
    expect(missingErr.path).toEqual(['color', 'missing'])

    const pBase = irToken({
      path: ['color', 'prefix'],
      type: 'color',
      value: { kind: 'literal', type: 'color', value: '#111' },
      source: { kind: 'dsl' },
    })
    const aBase = irToken({
      path: ['color', 'a'],
      type: 'color',
      value: { kind: 'literal', type: 'color', value: '#222' },
      source: { kind: 'dsl' },
    })
    const bBase = irToken({
      path: ['color', 'b'],
      type: 'color',
      value: { kind: 'literal', type: 'color', value: '#333' },
      source: { kind: 'dsl' },
    })
    const cycDoc = irDocument({
      tokens: [pBase, aBase, bBase],
      sysIds: [pBase.id, aBase.id, bBase.id],
      themes: {
        dark: [
          irToken({ path: ['color', 'prefix'], type: 'color', value: { kind: 'alias', ref: ['color', 'a'] }, source: { kind: 'dsl' } }),
          irToken({ path: ['color', 'a'], type: 'color', value: { kind: 'alias', ref: ['color', 'b'] }, source: { kind: 'dsl' } }),
          irToken({ path: ['color', 'b'], type: 'color', value: { kind: 'alias', ref: ['color', 'a'] }, source: { kind: 'dsl' } }),
        ],
      },
    })
    const themeCycleErr = captureError(() => resolveDocument(cycDoc, analyzeDocument(cycDoc)))
    expect(themeCycleErr.code).toBe('CYCLE')
    expect(themeCycleErr.message).toBe('Circular token reference: color.a → color.b → color.a')
    expect(themeCycleErr.path).toEqual(['color', 'a'])

    const fallbackErr = captureError(() =>
      throwGraphFailure({
        base: { nodes: new Map(), adjacency: new Map(), edges: [], order: [], issues: [] },
        themes: new Map(),
        issues: [{ code: 'CYCLE', nodes: [], paths: [['color', 'x'], ['color', 'y']] }],
      }),
    )
    expect(fallbackErr.code).toBe('CYCLE')
    expect(fallbackErr.message).toBe('Circular token reference: color.x → color.y')
    expect(fallbackErr.path).toEqual(['color', 'x'])

    const emptyPathErr = captureError(() =>
      throwGraphFailure({
        base: { nodes: new Map(), adjacency: new Map(), edges: [], order: [], issues: [] },
        themes: new Map(),
        issues: [{ code: 'CYCLE', nodes: [], paths: [] }],
      }),
    )
    expect(emptyPathErr.path).toBeUndefined()
  })

  test('text alias ref + lineHeight lhRef, text safety errors, and text collision', () => {
    const pal = defineTokens('text', {
      palH: { size: '2rem', lineHeight: 1.2 },
      palCompact: { size: '1rem' },
    })
    const resolved = resolveTheme(
      defineTheme({
        base: {
          text: {
            heading: pal.palH,
            compact: pal.palCompact,
          },
        },
      }),
    )
    expect(resolved.vars['--text-heading']).toBe('var(--text-pal-h)')
    expect(resolved.vars['--text-heading--line-height']).toBe('var(--text-pal-h--line-height)')
    const headingLh = resolved.tokens.find((t) => t.varName === '--text-heading--line-height')
    expect(headingLh?.ref).toBe('--text-pal-h--line-height')
    expect(resolved.tokens.some((t) => t.varName === '--text-compact--line-height')).toBe(false)

    const badSizeErr = captureError(() =>
      resolveTheme(defineTheme({ base: { text: { bad: { size: '1rem; color: red' } } } })),
    )
    expect(badSizeErr.code).toBe('UNSAFE_CSS_TOKEN')
    expect(badSizeErr.message).toContain("Value of token 'text.bad'")

    const badLhErr = captureError(() =>
      resolveTheme(defineTheme({ base: { text: { bad: { size: '1rem', lineHeight: '1.2; x: 1' } } } })),
    )
    expect(badLhErr.code).toBe('UNSAFE_CSS_TOKEN')
    expect(badLhErr.message).toContain("Line height of token 'text.bad'")

    const collideErr = captureError(() =>
      resolveTheme(
        defineTheme({
          base: {
            text: {
              'a-b': { size: '1rem', lineHeight: 1.2 },
              a: { b: { size: '2rem', lineHeight: 1.4 } },
            },
          },
        }),
      ),
    )
    expect(collideErr.code).toBe('NAME_COLLISION')
    expect(collideErr.path).toBeDefined()
  })

  test('sorts and freezes schemes, themes, refs, validates breakpoints, inline refLayer, self-alias, and invalid schemes/prefixes', () => {
    const pal = defineTokens('color', { z: '#111', a: '#222' })
    const def = defineTheme({
      base: {
        color: { x: pal.z, y: pal.a },
        breakpoint: {
          tablet: { sm: '640.55px' },
          bad1: '640px extra',
          bad2: 'x640px',
          bad3: '640.px',
        },
      },
      themes: {
        z: { color: { y: '#000', x: '#fff' } },
        a: { color: { x: '#333' } },
      },
      schemes: {
        z: 'dark',
        a: 'light',
      },
    })
    const resolved = resolveTheme(def)
    expect(Object.isFrozen(resolved.schemes)).toBe(true)
    expect(Object.keys(resolved.schemes)).toEqual(['a', 'z'])
    expect(Object.keys(resolved.themes)).toEqual(['a', 'z'])
    expect(resolved.tokens.slice(0, 2).map((t) => t.path[1])).toEqual(['a', 'z'])
    expect(resolved.themes.z.map((t) => t.path[1])).toEqual(['x', 'y'])
    expect(resolved.breakpoints['tablet-sm']).toEqual({ value: '640.55px', px: 640.55 })
    expect(resolved.breakpoints.bad1?.px).toBeNull()
    expect(resolved.breakpoints.bad2?.px).toBeNull()
    expect(resolved.breakpoints.bad3?.px).toBeNull()

    const inlined = resolveTheme(def, { refLayer: 'inline' })
    const xInline = inlined.tokens.find((t) => t.varName === '--color-x')!
    expect('ref' in xInline).toBe(false)
    expect(inlined.vars['--color-x']).toBe('#111')

    const selfErr = captureError(() =>
      resolveTheme(defineTheme({ base: { color: { a: '#111' } } }), {
        aliases: () => '--color-a',
      }),
    )
    expect(selfErr.code).toBe('NAME_COLLISION')
    expect(selfErr.path).toEqual(['color', 'a'])
    expect(selfErr.message).toContain('cannot target itself')

    const badPrefixErr = captureError(() =>
      resolveTheme(defineTheme({ base: { color: { a: '#111' } } }), {
        prefix: 'bad prefix!',
      }),
    )
    expect(badPrefixErr.code).toBe('UNSAFE_CSS_TOKEN')
    expect(badPrefixErr.message).toContain("CSS variable name of token 'color.a'")

    const badSchemeDoc = irDocument({
      tokens: [
        irToken({
          path: ['color', 'a'],
          type: 'color',
          value: { kind: 'literal', type: 'color', value: '#111' },
          source: { kind: 'dsl' },
        }),
      ],
      sysIds: ['["color","a"]'],
      schemes: { dark: 'invalid' as 'dark' },
    })
    const badSchemeErr = captureError(() => resolveDocument(badSchemeDoc, analyzeDocument(badSchemeDoc)))
    expect(badSchemeErr.code).toBe('BAD_VALUE')
    expect(badSchemeErr.message).toContain("Color scheme of 'dark'")
  })
})
