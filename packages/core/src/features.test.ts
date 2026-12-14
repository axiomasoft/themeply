import { describe, expect, test } from 'vitest'
import {
  ThemeplyError,
  applyThemePatch,
  composeTenantTheme,
  createContractValidatorExtension,
  createSheetApplier,
  defineAxesTheme,
  defineContract,
  defineTheme,
  defineTokens,
  extendTheme,
  resolveAxesTheme,
  resolveTheme,
  serializeAxesCss,
  serializeThemeCss,
  validateThemeContract,
  type StandardSchemaV1,
  type SheetTargetLike,
} from './index'
import { compileTheme } from './pipeline/compile'
import { irFromDefinition } from './model/from-definition'
import { toThemeDefinition } from './model/to-definition'
import { fromDTCG } from './dtcg/from-dtcg'
import { isToken } from './types'

describe('Step 1 — Graph-aware resolve, serialize, patch, and DTCG upgrades', () => {
  test('AUD-01: theme blocks keep var() in referenced/all mode and propagate in composeTenantTheme across all refLayer modes', () => {
    const baseSeed = defineTheme({
      base: {
        color: {
          action: { primary: '#2563eb' },
        },
      },
    })
    const theme = defineTheme({
      base: {
        color: {
          action: { primary: '#2563eb' },
          btn: { bg: baseSeed.sys.color.action.primary },
        },
      },
      themes: {
        dark: {
          color: {
            action: { primary: '#3b82f6' },
          },
        },
      },
    })

    for (const refLayer of ['referenced', 'all'] as const) {
      const resolved = resolveTheme(theme, { refLayer })
      expect(resolved.dependents?.['--color-action-primary']).toContain('--color-btn-bg')
      const css = serializeThemeCss(resolved)
      const darkBlock = css.slice(css.indexOf('[data-theme="dark"]'))
      expect(darkBlock).toContain('--color-action-primary: #3b82f6;')
      expect(darkBlock).toContain('--color-btn-bg: var(--color-action-primary);')

      const composed = composeTenantTheme(resolved, {
        base: { color: { action: { primary: '#dc2626' } } },
        themes: { dark: { color: { action: { primary: '#ef4444' } } } },
      })
      expect(composed.themes.dark?.['--color-action-primary']).toBe('#ef4444')
      expect(composed.themes.dark?.['--color-btn-bg']).toBe('var(--color-action-primary)')
    }

    const inlineResolved = resolveTheme(theme, { refLayer: 'inline' })
    expect(inlineResolved.dependents?.['--color-action-primary']).toContain('--color-btn-bg')
    const inlineComposed = composeTenantTheme(inlineResolved, {
      base: { color: { action: { primary: '#dc2626' } } },
      themes: { dark: { color: { action: { primary: '#ef4444' } } } },
    })
    expect(inlineComposed.base['--color-btn-bg']).toBe('#dc2626')
    expect(inlineComposed.themes.dark?.['--color-btn-bg']).toBe('#ef4444')
    expect(inlineComposed.resolvedThemes.dark?.['--color-btn-bg']).toBe('#ef4444')

    const inlinePatch = applyThemePatch(inlineResolved, { color: { action: { primary: '#059669' } } })
    expect(inlinePatch.vars['--color-btn-bg']).toBe('#059669')
  })

  test('AUD-02: trusted patch resolves sibling & theme overlay Token refs and catches cross-graph cycles', () => {
    const baseSeed = defineTheme({
      base: {
        color: {
          a: '#111111',
          b: '#222222',
        },
      },
    })
    const theme = defineTheme({
      base: {
        color: {
          a: '#111111',
          b: baseSeed.sys.color.a,
        },
      },
      themes: {
        dark: {
          color: { a: '#eeeeee' },
        },
      },
    })
    const resolved = resolveTheme(theme)

    // Cross-graph cycle: base has b -> a, patch sets a -> b
    expect(() =>
      applyThemePatch(resolved, { color: { a: baseSeed.sys.color.b } }, { policy: 'trusted' }),
    ).toThrow(ThemeplyError)

    // Sibling resolution in same patch + theme overlay resolution
    const composed = composeTenantTheme(
      resolved,
      {
        themes: {
          dark: {
            color: {
              b: baseSeed.sys.color.a,
            },
          },
        },
      },
      { policy: 'trusted' },
    )
    expect(composed.themes.dark?.['--color-b']).toBe('#eeeeee')
  })

  test('AUD-09 & light-dark(): @property rejects system/currentColor keywords and supports light-dark strategy', () => {
    const theme = defineTheme({
      base: {
        color: {
          bg: { page: '#ffffff' },
          ink: 'CanvasText',
          mixed: 'color-mix(in oklch, currentColor 50%, #000000)',
        },
      },
      themes: {
        dark: {
          color: {
            bg: { page: '#09090b' },
          },
        },
      },
    })
    const resolved = resolveTheme(theme)
    const propCss = serializeThemeCss(resolved, { emitProperty: 'color' })
    expect(propCss).toContain('@property --color-bg-page')
    expect(propCss).not.toContain('@property --color-ink')
    expect(propCss).not.toContain('@property --color-mixed')

    const lightDarkCss = serializeThemeCss(resolved, { colorSchemeStrategy: 'light-dark' })
    expect(lightDarkCss).toContain('color-scheme: light dark;')
    expect(lightDarkCss).toContain('--color-bg-page: light-dark(#ffffff, #09090b);')
    expect(lightDarkCss).not.toContain('--color-bg-page: #09090b;')

    const hybridCss = serializeThemeCss(resolved, { colorSchemeStrategy: 'hybrid' })
    expect(hybridCss).toContain('--color-bg-page: light-dark(#ffffff, #09090b);')
    expect(hybridCss).toContain('[data-theme="dark"]')
    expect(hybridCss).toContain('--color-bg-page: #09090b;')
  })

  test('AUD-08: fromDTCG handles 2000-token deep chain in O(N), supports inputs/resolutionOrder, and toThemeDefinition keeps themeRefs', () => {
    const colorGroup: Record<string, unknown> = { $type: 'color', t0: { $value: '#123456' } }
    for (let i = 1; i < 2000; i++) {
      // 10 independent 200-deep chains so both fromDTCG O(N) scaling and resolveTheme (GRAPH_MAX_DEPTH=256) pass
      colorGroup[`t${i}`] = i % 200 === 0 ? { $value: '#123456' } : { $value: `{color.t${i - 1}}` }
    }
    const start = performance.now()
    const { definition } = fromDTCG({ color: colorGroup })
    const elapsed = performance.now() - start
    expect(elapsed).toBeLessThan(1500)
    const resolved = resolveTheme(definition)
    expect(resolved.vars['--color-t-1999']).toBe('var(--color-t-1998)')

    // Resolver 2025.10 multi-modifier inputs + resolutionOrder
    const bundle = {
      'base.json': { color: { $type: 'color', bg: { $value: '#ffffff' } } },
      'dark.json': { color: { $type: 'color', bg: { $value: '#111111' } } },
      'compact.json': { space: { $type: 'dimension', md: { $value: { value: 8, unit: 'px' } } } },
      'comfortable.json': { space: { $type: 'dimension', md: { $value: { value: 16, unit: 'px' } } } },
      'tokens.resolver.json': {
        version: '2025.10',
        sets: { base: { sources: [{ $ref: './base.json' }] } },
        modifiers: {
          mode: { default: 'light', contexts: { light: [{ $ref: './base.json' }], dark: [{ $ref: './dark.json' }] } },
          density: { default: 'comfortable', contexts: { compact: [{ $ref: './compact.json' }], comfortable: [{ $ref: './comfortable.json' }] } },
        },
        resolutionOrder: [
          { $ref: '#/sets/base' },
          { $ref: '#/modifiers/mode' },
          { $ref: '#/modifiers/density' },
        ],
      },
    }
    const sliced = fromDTCG(bundle as never, { inputs: { mode: 'dark', density: 'compact' } })
    const slicedResolved = resolveTheme(sliced.definition)
    expect(slicedResolved.vars['--color-bg']).toBe('#111111')
    expect(slicedResolved.vars['--spacing-md']).toBe('8px')

    // toThemeDefinition preserves themeRefs
    const pal = defineTokens('color', { darkPalette: { 900: '#09090b' } })
    const baseDef = defineTheme({
      base: { color: { bg: '#ffffff' } },
      themes: { dark: { color: { bg: pal.darkPalette[900] } } },
    })
    const doc = irFromDefinition(baseDef, { kind: 'dsl' })
    const roundTrippedDef = toThemeDefinition(doc)
    expect(isToken(roundTrippedDef.themes.dark?.color?.bg)).toBe(true)
    expect(resolveTheme(roundTrippedDef).themes.dark?.[0]?.value).toBe('#09090b')
  })
})

describe('Step 1.5 — SheetApplier, Contracts, extendTheme, and Multi-Axis Themes', () => {
  test('createSheetApplier uses adoptedStyleSheets when available and falls back to <style nonce>', () => {
    class MockSheet {
      text = ''
      replaceSync(css: string) {
        this.text = css
      }
    }
    const adoptedTarget: SheetTargetLike = {
      adoptedStyleSheets: [],
      defaultView: { CSSStyleSheet: MockSheet },
    }
    const sheetApplier = createSheetApplier({ target: adoptedTarget, selector: ':root', layer: 'themeply.tenant' })
    sheetApplier.apply({ '--color-bg': '#ffffff' })
    expect(adoptedTarget.adoptedStyleSheets).toHaveLength(1)
    expect((adoptedTarget.adoptedStyleSheets![0] as MockSheet).text).toContain('@layer themeply.tenant')
    expect((adoptedTarget.adoptedStyleSheets![0] as MockSheet).text).toContain('--color-bg: #ffffff;')

    // Re-attaches if external framework resets adoptedStyleSheets
    adoptedTarget.adoptedStyleSheets = []
    sheetApplier.apply({ '--color-bg': '#000000' })
    expect(adoptedTarget.adoptedStyleSheets).toHaveLength(1)

    expect(() => sheetApplier.applyCss('body {} </style><script>alert(1)</script>')).toThrow(ThemeplyError)
    sheetApplier.clear()
    expect((adoptedTarget.adoptedStyleSheets![0] as MockSheet).text).toBe('')
    sheetApplier.dispose()
    expect(adoptedTarget.adoptedStyleSheets).toHaveLength(0)

    // Fallback <style> with nonce
    const appended: Array<{ textContent: string | null; attrs: Record<string, string>; removed: boolean }> = []
    const fallbackTarget: SheetTargetLike = {
      head: {
        appendChild(node: unknown) {
          appended.push(node as (typeof appended)[number])
          return node
        },
      },
      createElement() {
        const el = {
          textContent: null as string | null,
          attrs: {} as Record<string, string>,
          removed: false,
          setAttribute(k: string, v: string) {
            el.attrs[k] = v
          },
          remove() {
            el.removed = true
          },
        }
        return el
      },
    }
    const styleApplier = createSheetApplier({ target: fallbackTarget, layer: false, nonce: 'n-123' })
    styleApplier.apply({ '--color-fg': '#111111' })
    expect(appended).toHaveLength(1)
    expect(appended[0]!.attrs.nonce).toBe('n-123')
    expect(appended[0]!.textContent).toContain('--color-fg: #111111;')
    styleApplier.dispose()
    expect(appended[0]!.removed).toBe(true)
  })

  test('defineContract validates StandardSchemaV1 sync schemas and plugs into compileTheme', () => {
    const hexSchema: StandardSchemaV1<string, string> = {
      '~standard': {
        version: 1,
        vendor: 'test',
        validate(val) {
          return typeof val === 'string' && /^#[\da-f]{6}$/i.test(val)
            ? { value: val }
            : { issues: [{ message: 'Expected #rrggbb hex color' }] }
        },
      },
    }
    const contract = defineContract({
      name: 'ui',
      tokens: {
        'color.bg.page': { type: 'color', schema: hexSchema },
        'space.md': { type: 'dimension' },
        'color.optional': { type: 'color', required: false },
      },
    })

    const validTheme = defineTheme({
      base: {
        color: { bg: { page: '#ffffff' } },
        space: { md: '1rem' },
      },
    })
    const compiled = compileTheme(validTheme, {
      extensions: [createContractValidatorExtension(contract)],
    })
    expect(compiled.diagnostics).toHaveLength(0)

    const invalidTheme = defineTheme({
      base: {
        color: { bg: { page: 'rgb(0, 0, 0)' } },
      },
    })
    const diags = validateThemeContract(contract, resolveTheme(invalidTheme))
    expect(diags).toHaveLength(2)
    expect(() =>
      compileTheme(invalidTheme, { extensions: [createContractValidatorExtension(contract)] }),
    ).toThrow(ThemeplyError)
  })

  test('extendTheme immutably merges base tokens, themes, and schemes', () => {
    const pal = defineTokens('color', { brand: { 500: '#2563eb', 600: '#1d4ed8' } })
    const parent = defineTheme({
      base: {
        color: { bg: { page: '#ffffff' }, action: { primary: pal.brand[500] } },
      },
      themes: {
        dark: { color: { bg: { page: '#09090b' } } },
      },
    })
    const child = extendTheme(parent, {
      base: {
        color: { action: { primary: pal.brand[600] }, text: '#111111' },
      },
      themes: {
        dark: { color: { text: '#f9fafb' } },
        hc: { color: { bg: { page: '#000000' } } },
      },
      schemes: { hc: 'dark' },
    })

    expect(resolveTheme(parent).vars['--color-action-primary']).toBe('var(--color-brand-500)')
    const resolvedChild = resolveTheme(child)
    expect(resolvedChild.vars['--color-action-primary']).toBe('var(--color-brand-600)')
    expect(resolvedChild.vars['--color-brand-600']).toBe('#1d4ed8')
    expect(resolvedChild.vars['--color-text']).toBe('#111111')
    expect(resolvedChild.themes.dark?.find((t) => t.varName === '--color-bg-page')?.value).toBe('#09090b')
    expect(resolvedChild.themes.dark?.find((t) => t.varName === '--color-text')?.value).toBe('#f9fafb')
    expect(resolvedChild.schemes.hc).toBe('dark')
  })

  test('defineAxesTheme + resolveAxesTheme + serializeAxesCss compose N axes without Cartesian explosion', () => {
    const axesDef = defineAxesTheme({
      base: {
        color: { bg: { page: '#ffffff' }, action: { primary: '#2563eb' } },
        space: { md: '1rem' },
      },
      axes: {
        mode: {
          default: 'light',
          schemes: { light: 'light', dark: 'dark' },
          contexts: {
            light: {},
            dark: { color: { bg: { page: '#09090b' } } },
          },
        },
        brand: {
          default: 'core',
          binding: { kind: 'attribute', attribute: 'data-brand' },
          contexts: {
            core: {},
            amber: { color: { action: { primary: '#d97706' } } },
          },
        },
        density: {
          default: 'comfortable',
          binding: { kind: 'media', queries: { compact: '(max-width: 640px)' } },
          contexts: {
            comfortable: {},
            compact: { space: { md: '0.75rem' } },
          },
        },
      },
      variants: [
        {
          when: { mode: 'dark', brand: 'amber' },
          patch: { color: { action: { primary: '#f59e0b' } } },
        },
      ],
    })
    const resolved = resolveAxesTheme(axesDef)
    const css = serializeAxesCss(resolved, { nestedScopes: true })
    expect(css).toContain('[data-mode="dark"]')
    expect(css).toContain('[data-brand="amber"]')
    expect(css).toContain('@media (max-width: 640px)')
    expect(css).toContain('[data-mode="dark"][data-brand="amber"], [data-mode="dark"] [data-brand="amber"], [data-brand="amber"] [data-mode="dark"]')
    expect(css).toContain('--color-action-primary: #f59e0b;')
  })

  test('compileTheme validates malformed transform extension outputs & Resolver 2025.10 error branches', () => {
    const simple = defineTheme({ base: { color: { bg: '#ffffff' } } })

    const mkTransform = (name: string, transform: (resolved: ReturnType<typeof resolveTheme>) => unknown) => ({
      name,
      version: '1.0.0',
      apiVersion: 1 as const,
      stage: 'transform' as const,
      capability: 'transform' as const,
      cacheKey: `cache:${name}`,
      deterministic: true as const,
      transform: transform as never,
    })

    expect(() =>
      compileTheme(simple, {
        extensions: [mkTransform('bad-null', () => null)],
      }),
    ).toThrow(/ResolvedTheme object/)

    expect(() =>
      compileTheme(simple, {
        extensions: [mkTransform('bad-shape', () => ({}))],
      }),
    ).toThrow(/malformed ResolvedTheme/)

    expect(() =>
      compileTheme(simple, {
        extensions: [
          mkTransform('bad-unsafe', (resolved) => ({
            ...resolved,
            vars: Object.defineProperty({}, 'constructor', { value: 'bad', enumerable: true }),
          })),
        ],
      }),
    ).toThrow(/unsafe key/)

    // Resolver 2025.10 validation branches
    const mkResolver = (overrides: Record<string, unknown>, extraFiles: Record<string, unknown> = {}) =>
      ({
        'base.json': { color: { $type: 'color', bg: { $value: '#ffffff' } } },
        ...extraFiles,
        'tokens.resolver.json': {
          version: '2025.10',
          sets: { base: { sources: [{ $ref: './base.json' }] } },
          modifiers: { mode: { default: 'light', contexts: { light: [{ $ref: './base.json' }] } } },
          ...overrides,
        },
      }) as never

    expect(() =>
      fromDTCG(
        mkResolver({
          modifiers: { bad: 'not-an-object' },
        }),
      ),
    ).toThrow(/must be an object/)

    expect(() =>
      fromDTCG(
        mkResolver({
          modifiers: { empty: { contexts: {} } },
        }),
      ),
    ).toThrow(/non-empty "contexts"/)

    expect(() =>
      fromDTCG(
        mkResolver({
          modifiers: { mode: { default: 'missing', contexts: { light: [{ $ref: './base.json' }] } } },
        }),
      ),
    ).toThrow(/does not match any context/)

    expect(() =>
      fromDTCG(
        mkResolver({
          sets: { base: { sources: [{ $ref: './does-not-exist.json' }] } },
        }),
        { inputs: { mode: 'light' } },
      ),
    ).toThrow(/does not resolve to a bundle file/)

    expect(() =>
      fromDTCG(
        mkResolver({
          modifiers: { req: { contexts: { a: [{ $ref: './base.json' }] } } },
          resolutionOrder: [{ $ref: '#/modifiers/req' }],
        }),
        { inputs: {} },
      ),
    ).toThrow(/without default/)

    expect(() =>
      fromDTCG(mkResolver({}), { inputs: { mode: 123 as never } }),
    ).toThrow(/must be a string/)

    expect(() =>
      fromDTCG(mkResolver({}), { inputs: { mode: 'unknown' } }),
    ).toThrow(/is not a valid context/)

    expect(() =>
      fromDTCG(
        mkResolver({
          resolutionOrder: [{ $ref: '#/resolutionOrder' }],
        }),
        { inputs: { mode: 'light' } },
      ),
    ).toThrow(/must not target #\/resolutionOrder/)

    expect(() =>
      fromDTCG(
        mkResolver({
          sets: { a: { $ref: '#/sets/b' }, b: { $ref: '#/sets/a' }, base: { sources: [{ $ref: './base.json' }] } },
          resolutionOrder: [{ $ref: '#/sets/a' }],
        }),
        { inputs: { mode: 'light' } },
      ),
    ).toThrow(/Circular \$ref/)

    expect(() =>
      fromDTCG(
        mkResolver({
          resolutionOrder: [{ $ref: '#/sets/nonexistent' }],
        }),
        { inputs: { mode: 'light' } },
      ),
    ).toThrow(/unresolved \$ref/)

    expect(() =>
      fromDTCG(
        mkResolver({
          resolutionOrder: ['bad-item'],
        }),
        { inputs: { mode: 'light' } },
      ),
    ).toThrow(/resolutionOrder item must be an object/)
  })
})
