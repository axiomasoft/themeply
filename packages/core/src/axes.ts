/**
 * Multi-axis theme composition & compound variants (`defineAxesTheme`, `resolveAxesTheme`, `serializeAxesCss`).
 * Eliminates Cartesian explosion (mode x brand x density x contrast) with deterministic specificity ordering.
 */

import {
  assertSafeAttributeValue,
  assertSafeBanner,
  assertSafeColorScheme,
  assertSafeCustomPropertyName,
  assertSafeDeclarationValue,
  assertSafeLayerName,
  assertSafeSelector,
  assertSafeThemeAttribute,
} from './css-safety'
import { defineThemeInternal } from './define'
import { ThemeplyError } from './errors'
import { compareCodeUnit, isUnsafeKey } from './internal/collections'
import { walkTree } from './internal/walk'
import { resolveTheme, type ResolveOptions } from './resolve'
import { isComputationallyIndependentColor, serializeThemeCss, type SerializeCssOptions } from './serialize'
import type {
  CssVarName,
  ResolvedTheme,
  ResolvedToken,
  SysPatch,
  SysTreeInput,
  ThemeDefinition,
  TokenTreeInput,
} from './types'

export type AxisBinding =
  | { readonly kind: 'attribute'; readonly attribute: string }
  | { readonly kind: 'media'; readonly queries: Readonly<Record<string, string>> }
  | { readonly kind: 'selector'; readonly selectors: Readonly<Record<string, string>> }
  | { readonly kind: 'container'; readonly name?: string | undefined; readonly queries: Readonly<Record<string, string>> }

export interface ThemeAxisConfig<TSys extends SysTreeInput = SysTreeInput, TContext extends string = string> {
  readonly default: TContext
  readonly binding?: AxisBinding | undefined
  readonly schemes?: Partial<Record<TContext, 'light' | 'dark'>> | undefined
  readonly contexts: Readonly<Record<TContext, SysPatch<TSys> | TokenTreeInput>>
}

export type AxisContextName<TAxis> = TAxis extends { readonly contexts: infer C }
  ? keyof C & string
  : string

export interface CompoundVariant<
  TSys extends SysTreeInput = SysTreeInput,
  TAxesMap extends Record<string, ThemeAxisConfig<TSys, string>> = Record<string, ThemeAxisConfig<TSys, string>>,
> {
  readonly when: Partial<{
    readonly [K in keyof TAxesMap]: AxisContextName<TAxesMap[K]> | readonly AxisContextName<TAxesMap[K]>[]
  }>
  readonly scheme?: 'light' | 'dark' | undefined
  readonly patch: SysPatch<TSys> | TokenTreeInput
}

export interface AxesThemeConfig<
  TSys extends SysTreeInput = SysTreeInput,
  TAxesMap extends Record<string, ThemeAxisConfig<NoInfer<TSys>, string>> = Record<string, ThemeAxisConfig<NoInfer<TSys>, string>>,
> {
  readonly base: TSys
  readonly axes: TAxesMap
  readonly variants?: readonly CompoundVariant<NoInfer<TSys>, NoInfer<TAxesMap>>[] | undefined
  readonly baseScheme?: 'light' | 'dark' | undefined
}

export interface AxesThemeDefinition<
  TSys extends SysTreeInput = SysTreeInput,
  TAxesMap extends Record<string, ThemeAxisConfig<TSys, string>> = Record<string, ThemeAxisConfig<TSys, string>>,
> {
  readonly baseDefinition: ThemeDefinition<TSys, string>
  readonly axisOrder: readonly (keyof TAxesMap & string)[]
  readonly axes: TAxesMap
  readonly variants: readonly CompoundVariant<TSys, TAxesMap>[]
}

export interface ResolvedAxisContext {
  readonly axis: string
  readonly context: string
  readonly scheme?: 'light' | 'dark' | undefined
  readonly tokens: readonly ResolvedToken[]
}

export interface ResolvedCompoundVariant {
  readonly when: Readonly<Record<string, readonly string[]>>
  readonly scheme?: 'light' | 'dark' | undefined
  readonly tokens: readonly ResolvedToken[]
}

export interface ResolvedAxesTheme {
  readonly base: ResolvedTheme<string>
  readonly axisOrder: readonly string[]
  readonly bindings: Readonly<Record<string, AxisBinding>>
  readonly defaults: Readonly<Record<string, string>>
  readonly contexts: readonly ResolvedAxisContext[]
  readonly variants: readonly ResolvedCompoundVariant[]
}

export interface SerializeAxesCssOptions extends Omit<SerializeCssOptions, 'themeAttribute'> {
  /** Generate descendant selectors for compound attribute rules (`[a][b], [a] [b], [b] [a]`). */
  readonly nestedScopes?: boolean | undefined
}

function validateBinding(axisName: string, binding: AxisBinding): AxisBinding {
  if (binding.kind === 'attribute') {
    assertSafeThemeAttribute(binding.attribute, `Axis "${axisName}" binding attribute`)
    return Object.freeze({ kind: 'attribute', attribute: binding.attribute })
  }
  if (binding.kind === 'selector') {
    const selectors: Record<string, string> = {}
    for (const [ctx, sel] of Object.entries(binding.selectors)) {
      assertSafeSelector(sel, `Axis "${axisName}" context "${ctx}" selector`)
      selectors[ctx] = sel
    }
    return Object.freeze({ kind: 'selector', selectors: Object.freeze(selectors) })
  }
  if (binding.kind === 'media') {
    const queries: Record<string, string> = {}
    for (const [ctx, q] of Object.entries(binding.queries)) {
      assertSafeDeclarationValue(q, `Axis "${axisName}" media query "${ctx}"`)
      queries[ctx] = q
    }
    return Object.freeze({ kind: 'media', queries: Object.freeze(queries) })
  }
  if (binding.name !== undefined) {
    assertSafeAttributeValue(binding.name, `Axis "${axisName}" container name`)
  }
  const queries: Record<string, string> = {}
  for (const [ctx, q] of Object.entries(binding.queries)) {
    assertSafeDeclarationValue(q, `Axis "${axisName}" container query "${ctx}"`)
    queries[ctx] = q
  }
  return Object.freeze({
    kind: 'container',
    ...(binding.name !== undefined ? { name: binding.name } : {}),
    queries: Object.freeze(queries),
  })
}

/**
 * Defines a validated multi-axis theme with orthogonal axes (`mode`, `brand`, `density`, etc.)
 * and deterministic compound variants.
 */
export function defineAxesTheme<
  const TSys extends SysTreeInput,
  const TAxesMap extends Record<string, ThemeAxisConfig<NoInfer<TSys>, string>>,
>(config: AxesThemeConfig<TSys, TAxesMap>): AxesThemeDefinition<TSys, TAxesMap> {
  const axisOrder = Object.getOwnPropertyNames(config.axes) as (keyof TAxesMap & string)[]
  if (axisOrder.length === 0) {
    throw new ThemeplyError('BAD_VALUE', 'defineAxesTheme requires at least one axis')
  }

  const syntheticThemes: Record<string, SysPatch<TSys>> = {}
  const syntheticSchemes: Record<string, 'light' | 'dark'> = {}
  if (config.baseScheme !== undefined) {
    assertSafeColorScheme(config.baseScheme, 'baseScheme')
    syntheticSchemes.base = config.baseScheme
  }

  const rawAxes = config.axes as Record<string, ThemeAxisConfig<TSys, string>>
  const frozenAxes: Record<string, ThemeAxisConfig<TSys, string>> = {}
  for (const axisName of axisOrder) {
    if (isUnsafeKey(axisName)) {
      throw new ThemeplyError('UNSAFE_PATH', `Axis name "${axisName}" is reserved and not allowed`)
    }
    const axis = rawAxes[axisName]!
    const contextNames = Object.getOwnPropertyNames(axis.contexts)
    if (contextNames.length === 0) {
      throw new ThemeplyError('BAD_VALUE', `Axis "${axisName}" must define at least one context`)
    }
    if (!Object.hasOwn(axis.contexts, axis.default)) {
      throw new ThemeplyError(
        'BAD_VALUE',
        `Axis "${axisName}" default "${axis.default}" is not present in contexts`,
      )
    }

    const binding = validateBinding(
      axisName,
      axis.binding ?? { kind: 'attribute', attribute: `data-${axisName}` },
    )

    const axisSchemes = axis.schemes as Partial<Record<string, 'light' | 'dark'>> | undefined
    for (const ctxName of contextNames) {
      if (isUnsafeKey(ctxName)) {
        throw new ThemeplyError('UNSAFE_PATH', `Context name "${ctxName}" in axis "${axisName}" is reserved`)
      }
      assertSafeAttributeValue(ctxName, `Context name "${ctxName}"`)
      const syntheticKey = `__axis_${axisName}__${ctxName}`
      syntheticThemes[syntheticKey] = axis.contexts[ctxName] as SysPatch<TSys>
      const scheme = axisSchemes?.[ctxName]
      if (scheme !== undefined) {
        assertSafeColorScheme(scheme, `Scheme for ${axisName}.${ctxName}`)
        syntheticSchemes[syntheticKey] = scheme
      }
    }

    frozenAxes[axisName] = Object.freeze({
      default: axis.default,
      binding,
      ...(axis.schemes ? { schemes: Object.freeze({ ...axis.schemes }) } : {}),
      contexts: Object.freeze({ ...axis.contexts }),
    })
  }

  const variants = config.variants ?? []
  const frozenVariants: CompoundVariant<TSys, TAxesMap>[] = []
  for (let i = 0; i < variants.length; i++) {
    const v = variants[i]!
    const whenKeys = Object.getOwnPropertyNames(v.when)
    if (whenKeys.length === 0) {
      throw new ThemeplyError('BAD_VALUE', `CompoundVariant[${i}] "when" must match at least one axis`)
    }
    for (const axisName of whenKeys) {
      if (!Object.hasOwn(frozenAxes, axisName)) {
        throw new ThemeplyError('UNKNOWN_PATH', `CompoundVariant[${i}] references unknown axis "${axisName}"`, {
          path: [axisName],
        })
      }
      const axis = frozenAxes[axisName]!
      const rawMatch = (v.when as Record<string, string | readonly string[] | undefined>)[axisName]
      const list = Array.isArray(rawMatch) ? rawMatch : rawMatch !== undefined ? [rawMatch] : []
      if (list.length === 0) {
        throw new ThemeplyError('BAD_VALUE', `CompoundVariant[${i}] axis "${axisName}" match cannot be empty`)
      }
      for (const ctx of list) {
        if (!Object.hasOwn(axis.contexts, ctx)) {
          throw new ThemeplyError(
            'UNKNOWN_PATH',
            `CompoundVariant[${i}] references unknown context "${ctx}" for axis "${axisName}"`,
            { path: [axisName, ctx] },
          )
        }
      }
    }
    if (v.scheme !== undefined) assertSafeColorScheme(v.scheme, `CompoundVariant[${i}].scheme`)
    const syntheticKey = `__variant_${i}`
    syntheticThemes[syntheticKey] = v.patch as SysPatch<TSys>
    if (v.scheme !== undefined) syntheticSchemes[syntheticKey] = v.scheme
    frozenVariants.push(Object.freeze({ ...v }))
  }

  // Validate all base + patch paths & DAG via standard defineThemeInternal
  const baseDefinition = defineThemeInternal({
    base: config.base,
    themes: syntheticThemes,
    schemes: syntheticSchemes,
  })

  // Also ensure every variant patch has valid leaves
  for (const v of frozenVariants) {
    for (const _ of walkTree(v.patch as TokenTreeInput)) break
  }

  return Object.freeze({
    baseDefinition,
    axisOrder: Object.freeze([...axisOrder]),
    axes: Object.freeze(frozenAxes) as TAxesMap,
    variants: Object.freeze(frozenVariants),
  })
}

/**
 * Resolves a multi-axis theme definition without Cartesian explosion, validating DAGs across
 * all axes and compound variants.
 */
export function resolveAxesTheme<
  TSys extends SysTreeInput = SysTreeInput,
  TAxesMap extends Record<string, ThemeAxisConfig<TSys, string>> = Record<string, ThemeAxisConfig<TSys, string>>,
>(
  def: AxesThemeDefinition<TSys, TAxesMap>,
  opts: ResolveOptions = {},
): ResolvedAxesTheme {
  const fullResolved = resolveTheme(def.baseDefinition as unknown as ThemeDefinition<SysTreeInput, string>, opts)

  const bindings: Record<string, AxisBinding> = {}
  const defaults: Record<string, string> = {}
  const contexts: ResolvedAxisContext[] = []

  const rawAxes = def.axes as Record<string, ThemeAxisConfig<TSys, string>>
  for (const axisName of def.axisOrder) {
    const axis = rawAxes[axisName]!
    const axisSchemes = axis.schemes as Partial<Record<string, 'light' | 'dark'>> | undefined
    bindings[axisName] = axis.binding ?? { kind: 'attribute', attribute: `data-${axisName}` }
    defaults[axisName] = axis.default
    for (const ctxName of Object.getOwnPropertyNames(axis.contexts).sort(compareCodeUnit)) {
      const key = `__axis_${axisName}__${ctxName}`
      const tokens = fullResolved.themes[key] ?? []
      const scheme = axisSchemes?.[ctxName]
      contexts.push(
        Object.freeze({
          axis: axisName,
          context: ctxName,
          ...(scheme !== undefined ? { scheme } : {}),
          tokens,
        }),
      )
    }
  }

  const indexedVariants = def.variants.map((v, idx) => {
    const whenNormalized: Record<string, readonly string[]> = {}
    const whenAxes = Object.getOwnPropertyNames(v.when).sort(compareCodeUnit)
    for (const axisName of whenAxes) {
      const raw = (v.when as Record<string, string | readonly string[]>)[axisName]!
      whenNormalized[axisName] = Object.freeze(Array.isArray(raw) ? [...raw] : [raw])
    }
    const key = `__variant_${idx}`
    return {
      specificity: whenAxes.length,
      idx,
      resolved: Object.freeze({
        when: Object.freeze(whenNormalized),
        ...(v.scheme !== undefined ? { scheme: v.scheme } : {}),
        tokens: fullResolved.themes[key] ?? [],
      }),
    }
  })

  // Sort compound variants deterministically: fewer axes first, more specific axes override later
  indexedVariants.sort((a, b) => a.specificity - b.specificity || a.idx - b.idx)

  const baseOnly: ResolvedTheme<string> = Object.freeze({
    tokens: fullResolved.tokens,
    themes: Object.freeze({}),
    aliases: fullResolved.aliases,
    breakpoints: fullResolved.breakpoints,
    vars: fullResolved.vars,
    schemes: Object.freeze(
      Object.hasOwn(fullResolved.schemes, 'base') ? { base: fullResolved.schemes.base! } : {},
    ),
    ...(fullResolved.dependents !== undefined ? { dependents: fullResolved.dependents } : {}),
  })

  return Object.freeze({
    base: baseOnly,
    axisOrder: def.axisOrder,
    bindings: Object.freeze(bindings),
    defaults: Object.freeze(defaults),
    contexts: Object.freeze(contexts),
    variants: Object.freeze(indexedVariants.map((entry) => entry.resolved)),
  })
}

function tokenLines(
  tokens: readonly ResolvedToken[],
  availableVars: ReadonlySet<string>,
  scheme: 'light' | 'dark' | undefined,
  emitColorScheme: boolean,
  indent: string,
): string[] {
  const lines: string[] = []
  if (emitColorScheme && scheme !== undefined) {
    lines.push(`${indent}color-scheme: ${scheme};`)
  }
  for (const tok of tokens) {
    const val = tok.ref !== undefined && availableVars.has(tok.ref) ? `var(${tok.ref})` : tok.value
    assertSafeCustomPropertyName(tok.varName, 'CSS variable name')
    assertSafeDeclarationValue(val, `Value of '${tok.varName}'`)
    lines.push(`${indent}${tok.varName}: ${val};`)
  }
  return lines
}

function singleAxisSelector(binding: AxisBinding, context: string): string | undefined {
  if (binding.kind === 'attribute') {
    assertSafeAttributeValue(context, 'Axis context')
    return `[${binding.attribute}="${context}"]`
  }
  if (binding.kind === 'selector') {
    return binding.selectors[context]
  }
  return undefined
}

function cartesian<T>(arrays: readonly (readonly T[])[]): T[][] {
  let acc: T[][] = [[]]
  for (const arr of arrays) {
    const next: T[][] = []
    for (const prefix of acc) {
      for (const item of arr) next.push([...prefix, item])
    }
    acc = next
  }
  return acc
}

/**
 * Serializes a {@link ResolvedAxesTheme} into deterministic CSS respecting axis bindings,
 * `@layer` wrapping, media/container queries, and compound variant specificity ordering.
 */
export function serializeAxesCss(
  resolved: ResolvedAxesTheme,
  opts: SerializeAxesCssOptions = {},
): string {
  const {
    layer = 'themeply.tokens',
    selector = ':root',
    emitCustomMedia = true,
    customMediaPrefix = 'bp-',
    emitColorScheme = true,
    emitProperty = 'none',
    banner = '/* generated by @themeply/core */',
    nestedScopes = false,
  } = opts

  assertSafeSelector(selector, 'selector')
  if (layer !== false) assertSafeLayerName(layer, 'layer')
  if (banner !== false) assertSafeBanner(banner, 'banner')

  const baseCss = serializeThemeCss(resolved.base, {
    layer: false,
    selector,
    emitCustomMedia: false,
    customMediaPrefix,
    emitColorScheme,
    emitProperty: 'none',
    banner: false,
  })

  const availableVars = new Set<string>(Object.getOwnPropertyNames(resolved.base.vars))
  for (const ctx of resolved.contexts) {
    for (const tok of ctx.tokens) availableVars.add(tok.varName)
  }

  const blocks: string[] = [baseCss.trimEnd()]
  const useLayer = layer !== false
  const selIndent = useLayer ? '  ' : ''
  const varIndent = useLayer ? '    ' : '  '

  for (const ctx of resolved.contexts) {
    const binding = resolved.bindings[ctx.axis]
    if (!binding) continue
    const lines = tokenLines(ctx.tokens, availableVars, ctx.scheme, emitColorScheme, varIndent)
    if (lines.length === 0) continue

    if (binding.kind === 'media') {
      const query = binding.queries[ctx.context]
      if (!query) continue
      const inner = tokenLines(ctx.tokens, availableVars, ctx.scheme, emitColorScheme, `${varIndent}  `)
      blocks.push(`${selIndent}@media ${query} {\n${selIndent}  ${selector} {\n${inner.join('\n')}\n${selIndent}  }\n${selIndent}}`)
      continue
    }

    if (binding.kind === 'container') {
      const query = binding.queries[ctx.context]
      if (!query) continue
      const head = binding.name ? `@container ${binding.name} ${query}` : `@container ${query}`
      const inner = tokenLines(ctx.tokens, availableVars, ctx.scheme, emitColorScheme, `${varIndent}  `)
      blocks.push(`${selIndent}${head} {\n${selIndent}  ${selector} {\n${inner.join('\n')}\n${selIndent}  }\n${selIndent}}`)
      continue
    }

    const sel = singleAxisSelector(binding, ctx.context)
    if (!sel) continue
    assertSafeSelector(sel, 'Axis selector')
    blocks.push(`${selIndent}${sel} {\n${lines.join('\n')}\n${selIndent}}`)
  }

  for (const variant of resolved.variants) {
    const lines = tokenLines(variant.tokens, availableVars, variant.scheme, emitColorScheme, varIndent)
    if (lines.length === 0) continue

    const parts: string[][] = []
    for (const axisName of resolved.axisOrder) {
      const matchList = variant.when[axisName]
      if (!matchList) continue
      const binding = resolved.bindings[axisName]
      if (!binding) continue
      const sels = matchList
        .map((ctx) => singleAxisSelector(binding, ctx))
        .filter((s): s is string => s !== undefined)
      if (sels.length > 0) parts.push(sels)
    }
    if (parts.length === 0) continue

    const combos = cartesian(parts)
    const selectorsOut: string[] = []
    for (const combo of combos) {
      selectorsOut.push(combo.join(''))
      if (nestedScopes && combo.length === 2) {
        selectorsOut.push(`${combo[0]} ${combo[1]}`, `${combo[1]} ${combo[0]}`)
      }
    }
    const combinedSelector = selectorsOut.join(', ')
    assertSafeSelector(combinedSelector, 'CompoundVariant selector')
    blocks.push(`${selIndent}${combinedSelector} {\n${lines.join('\n')}\n${selIndent}}`)
  }

  const out: string[] = []
  if (banner !== false) out.push(banner)
  if (useLayer) {
    const body = blocks
      .map((b, i) =>
        i === 0
          ? b
              .split('\n')
              .map((line) => `  ${line}`)
              .join('\n')
          : b,
      )
      .join('\n')
    out.push(`@layer ${layer} {\n${body}\n}`)
  } else {
    out.push(blocks.join('\n'))
  }
  if (emitCustomMedia) {
    for (const name of Object.getOwnPropertyNames(resolved.base.breakpoints)) {
      const bp = resolved.base.breakpoints[name]!
      out.push(`@custom-media --${customMediaPrefix}${name} (min-width: ${bp.value});`)
    }
  }
  if (emitProperty === 'color') {
    for (const token of resolved.base.tokens) {
      if (token.type !== 'color' || !isComputationallyIndependentColor(token.value)) continue
      out.push(`@property ${token.varName} { syntax: "<color>"; inherits: true; initial-value: ${token.value}; }`)
    }
  }
  return `${out.join('\n')}\n`
}

export type { CssVarName }
