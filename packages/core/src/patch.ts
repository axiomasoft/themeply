/**
 * Tenant-патч (P6.1) + multi-tenant composition (`composeTenantTheme` / `applyTenantThemePatch`).
 * Single canonical path/value policy shared with `schema.ts`.
 */

import {
  assertSafeAttributeValue,
  assertSafeCustomPropertyName,
  assertSafeDeclarationValue,
  assertSafeLayerName,
  assertSafeSelector,
  assertSafeThemeAttribute,
} from './css-safety'
import { ThemeplyError } from './errors'
import { canonicalPathKey, compareCodeUnit, isTextStyleObject, isUnsafeKey } from './internal/collections'
import { ALLOWED_TENANT_TYPES, validateTenantTextValue, validateTenantValue } from './patch-grammar'
import {
  DEFAULT_TENANT_TRUST,
  isPathPatchable,
  inspectPatchValue,
  isReservedPatchKey,
  isSafePatchKey,
  resolveTenantPatchPolicy,
  type TenantPatchPolicy,
  type TenantPatchPolicyOptions,
  type TenantTrustLevel,
} from './patch-policy'
import { isToken } from './types'
import type { CssVarName, ResolvedTheme, ResolvedToken, Token, TokenTreeInput } from './types'

/** Options for {@link applyThemePatch} / {@link serializeThemePatch}. */
export interface ApplyPatchOptions {
  /** Rule selector (default `':root'`). */
  selector?: string | undefined
  /** Cascade layer name, or `false` (default) to emit unwrapped rules. */
  layer?: string | false | undefined
  /** Trust policy level or scoped override options. Default `'branding'`. */
  policy?: TenantTrustLevel | TenantPatchPolicyOptions | undefined
}

/** `serializeThemePatch` shares all options of {@link ApplyPatchOptions}. */
export type SerializePatchOptions = ApplyPatchOptions

/** Validated result of a flat single-scope {@link applyThemePatch}. */
export interface ApplyPatchResult {
  readonly vars: Readonly<Record<CssVarName, string>>
  readonly css: string
}

/** Layered multi-tenant patch covering base overrides and named theme overrides. */
export interface TenantThemePatch {
  readonly base?: TokenTreeInput | undefined
  readonly themes?: Readonly<Record<string, TokenTreeInput>> | undefined
}

/** Options for {@link composeTenantTheme} / {@link applyTenantThemePatch}. */
export interface ComposeTenantOptions extends ApplyPatchOptions {
  /** Attribute name for `[attr="theme"]` blocks (default `'data-theme'`). */
  themeAttribute?: string | undefined
}

/** Multi-tenant composition output preserving strict precedence and per-scope isolation. */
export interface ComposeTenantResult {
  readonly base: Readonly<Record<CssVarName, string>>
  readonly themes: Readonly<Record<string, Readonly<Record<CssVarName, string>>>>
  readonly resolvedThemes: Readonly<Record<string, Readonly<Record<CssVarName, string>>>>
  readonly css: string
}

interface PatchLeaf {
  readonly path: string[]
  readonly value: unknown
}

function indexTokensByPath(base: ResolvedTheme): Map<string, ResolvedToken[]> {
  const index = new Map<string, ResolvedToken[]>()
  for (const token of base.tokens) {
    const key = canonicalPathKey(token.path)
    const bucket = index.get(key)
    if (bucket) bucket.push(token)
    else index.set(key, [token])
  }
  return index
}

function serializeVars(vars: Readonly<Record<string, string>>, selector: string, layer: string | false): string {
  const indent = layer !== false ? '  ' : ''
  const lines = Object.getOwnPropertyNames(vars).map((name) => `${indent}  ${name}: ${vars[name]!};`)
  const block = `${indent}${selector} {\n${lines.join('\n')}\n${indent}}`
  return layer !== false ? `@layer ${layer} {\n${block}\n}\n` : `${block}\n`
}

function rejectLimit(path: readonly string[], hint: string): never {
  throw new ThemeplyError('PATCH_LIMIT', 'Tenant patch exceeds the selected trust bounds', { path, hint })
}

function rejectUnicode(path: readonly string[], hint: string): never {
  throw new ThemeplyError('PATCH_UNICODE', 'Tenant patch contains a disallowed Unicode sequence', { path, hint })
}

function assertValueSafe(raw: string, path: readonly string[], policy: TenantPatchPolicy): void {
  const verdict = inspectPatchValue(raw, policy.bounds)
  if (verdict.ok) return
  if (verdict.reason === 'length') {
    rejectLimit(path, `Shorten the value or select a higher trust policy (max ${policy.bounds.maxValueLength} characters)`)
  }
  if (verdict.reason === 'surrogate') {
    rejectUnicode(path, 'Replace invalid UTF-16 surrogates with well-formed text')
  }
  rejectUnicode(path, 'Remove Unicode control and bidi-override characters from tenant values')
}

function assertKeySafe(key: string, path: readonly string[], policy: TenantPatchPolicy): void {
  if (isReservedPatchKey(key)) {
    throw new ThemeplyError(
      'UNSAFE_PATH',
      'Tenant patch path segment is reserved and not allowed',
      { path: [...path, key], hint: 'Remove __proto__, constructor and prototype keys from tenant JSON' },
    )
  }
  if (!isSafePatchKey(key, policy.bounds)) {
    const verdict = inspectPatchValue(key, { ...policy.bounds, maxValueLength: policy.bounds.maxKeyLength })
    if (verdict.ok === false && verdict.reason === 'surrogate') {
      rejectUnicode(path, 'Replace invalid UTF-16 surrogates in object keys')
    }
    if (verdict.ok === false && verdict.reason === 'unicode') {
      rejectUnicode(path, 'Remove Unicode control characters from object keys')
    }
    if (key.length > policy.bounds.maxKeyLength) {
      rejectLimit(path, `Shorten the object key (max ${policy.bounds.maxKeyLength} characters)`)
    }
    throw new ThemeplyError(
      'BAD_VALUE',
      'Tenant patch object key is not in the allowed alphabet',
      { path: [...path, key], hint: 'Use keys matching [A-Za-z0-9_-]{1,64}' },
    )
  }
}

function collectPatchLeaves(patch: unknown, policy: TenantPatchPolicy): PatchLeaf[] {
  if (patch === null || typeof patch !== 'object' || Array.isArray(patch)) {
    throw new ThemeplyError('BAD_VALUE', 'Tenant patch must be a JSON object', {
      hint: 'Send a plain object of token path groups, not an array or primitive',
    })
  }

  const leaves: PatchLeaf[] = []
  const stack: { node: object; path: string[]; depth: number }[] = [{ node: patch, path: [], depth: 0 }]
  let keys = 0

  while (stack.length > 0) {
    const current = stack.pop()!
    if (current.depth > policy.bounds.maxDepth) {
      rejectLimit(current.path, `Flatten the patch (max depth ${policy.bounds.maxDepth} for ${policy.trust})`)
    }

    for (const key of Object.getOwnPropertyNames(current.node)) {
      keys += 1
      if (keys > policy.bounds.maxKeys) {
        rejectLimit(current.path, `Reduce the number of keys (max ${policy.bounds.maxKeys} for ${policy.trust})`)
      }
      assertKeySafe(key, current.path, policy)

      const value = (current.node as Record<string, unknown>)[key]
      const childPath = [...current.path, key]

      if (isToken(value)) {
        if (!policy.allowTokenReferences) {
          throw new ThemeplyError('PATCH_POLICY', 'Tenant patch must not supply token graph references', {
            path: childPath,
            hint: 'Send a literal value, or select the trusted policy for owner-authored references',
          })
        }
        leaves.push({ path: childPath, value })
        continue
      }

      if (isTextStyleObject(value)) {
        assertValueSafe(value.size, childPath, policy)
        if (value.lineHeight !== undefined) {
          const lineHeight = typeof value.lineHeight === 'number' ? String(value.lineHeight) : value.lineHeight
          if (typeof lineHeight === 'string') assertValueSafe(lineHeight, childPath, policy)
        }
        leaves.push({ path: childPath, value })
        continue
      }

      if (typeof value === 'string' || typeof value === 'number' || typeof value === 'boolean') {
        if (typeof value === 'boolean') {
          throw new ThemeplyError('BAD_VALUE', 'Tenant patch values must be strings, numbers or text composites', {
            path: childPath,
            hint: 'Replace booleans with a typed token value',
          })
        }
        assertValueSafe(String(value), childPath, policy)
        leaves.push({ path: childPath, value })
        continue
      }

      if (value === null || typeof value !== 'object' || Array.isArray(value)) {
        throw new ThemeplyError('BAD_VALUE', 'Tenant patch nodes must be objects or typed leaves', {
          path: childPath,
          hint: 'Remove arrays, nulls and non-JSON token payloads',
        })
      }

      stack.push({ node: value, path: childPath, depth: current.depth + 1 })
    }
  }

  return leaves
}

function assertNoReferenceCycle(start: Token, path: readonly string[]): void {
  const seen = new Set<string>([canonicalPathKey(start.path)])
  let current: Token = start
  while (isToken(current.value)) {
    const next: Token = current.value
    const key = canonicalPathKey(next.path)
    if (seen.has(key)) {
      throw new ThemeplyError('PATCH_CYCLE', 'Tenant patch introduced a token reference cycle', {
        path,
        hint: 'Break the reference loop before applying the patch',
      })
    }
    seen.add(key)
    current = next
  }
}

function resolveTouchedVars(
  base: ResolvedTheme,
  patch: TokenTreeInput,
  policy: TenantPatchPolicy,
): Record<CssVarName, string> {
  const leaves = collectPatchLeaves(patch, policy)
  const tokensByPath = indexTokensByPath(base)
  const touched = new Map<CssVarName, string>()

  for (const { path, value } of leaves) {
    const allowed = isPathPatchable(path, policy)
    if (!allowed.ok) {
      const hint =
        allowed.reason === 'internal'
          ? 'Internal/private token paths are not patchable at this trust level'
          : allowed.reason === 'primitive'
            ? 'Primitive/palette paths stay owner-controlled unless policy is trusted'
            : allowed.reason === 'denied'
              ? 'This token path is explicitly denied by the active tenant policy'
              : 'branding allows semantic colors, fonts, radii and logos only; pass policy: "extended" or "trusted"'
      throw new ThemeplyError('PATCH_POLICY', 'Tenant patch path is outside the selected trust policy', { path, hint })
    }

    let leaf: unknown = value
    if (isToken(leaf)) {
      assertNoReferenceCycle(leaf, path)
      let current: Token | unknown = leaf
      while (isToken(current)) current = current.value
      leaf = current
    }

    const matches = tokensByPath.get(canonicalPathKey(path))
    if (matches === undefined || matches.length === 0) {
      throw new ThemeplyError('UNKNOWN_PATH', 'Tenant patch references an unknown path', {
        path,
        hint: 'Patch only paths that exist on the resolved base theme',
      })
    }

    const type = matches[0]!.type
    if (!ALLOWED_TENANT_TYPES.has(type)) {
      throw new ThemeplyError(
        'UNSUPPORTED_TENANT_TYPE',
        'Tenant patch touches a token type that is not allowed',
        {
          path,
          hint: `Allowed types: ${[...ALLOWED_TENANT_TYPES].join(', ')}`,
        },
      )
    }

    if (type === 'text') {
      const styled = validateTenantTextValue(leaf)
      const sizeToken = matches.find((t) => !t.varName.endsWith('--line-height'))
      if (sizeToken === undefined) {
        throw new ThemeplyError('UNKNOWN_PATH', 'Tenant patch path has no size variable in base', {
          path,
          hint: 'The base theme must expose the text size CSS variable',
        })
      }
      touched.set(sizeToken.varName, styled.size)
      if (styled.lineHeight !== undefined) {
        const lineHeightToken = matches.find((t) => t.varName.endsWith('--line-height'))
        if (lineHeightToken === undefined) {
          throw new ThemeplyError(
            'UNKNOWN_PATH',
            'Tenant patch sets lineHeight but base has no line-height companion variable',
            { path, hint: 'Define a text token with a line-height companion in the base theme' },
          )
        }
        touched.set(lineHeightToken.varName, styled.lineHeight)
      }
      continue
    }

    const normalized = validateTenantValue(type, leaf)
    touched.set(matches[0]!.varName, normalized)
  }

  const vars: Record<string, string> = {}
  for (const token of base.tokens) {
    if (touched.has(token.varName)) {
      Object.defineProperty(vars, token.varName, {
        value: touched.get(token.varName)!,
        writable: true,
        enumerable: true,
        configurable: true,
      })
    }
  }
  // Propagate touched targets into dependent legacy/custom aliases
  for (const { alias, target } of base.aliases) {
    if (touched.has(target) && !Object.hasOwn(vars, alias)) {
      Object.defineProperty(vars, alias, {
        value: `var(${target})`,
        writable: true,
        enumerable: true,
        configurable: true,
      })
    }
  }
  return vars as Record<CssVarName, string>
}

function validateBaseVarsSafety(base: ResolvedTheme): void {
  for (const name of Object.getOwnPropertyNames(base.vars)) {
    if (isUnsafeKey(name)) {
      throw new ThemeplyError('UNSAFE_PATH', `Resolved base variable key "${name}" is unsafe`)
    }
    assertSafeCustomPropertyName(name, `Base CSS variable "${name}"`)
    assertSafeDeclarationValue(base.vars[name]!, `Value of base CSS variable "${name}"`)
  }
}

/**
 * Validates a flat tenant sys-patch against `base`'s resolved token grammar and turns it into
 * frozen `{ vars, css }`. Empty `{}` patch returns empty `vars` and `":root {\n\n}\n"`.
 */
export function applyThemePatch(
  base: ResolvedTheme,
  patch: TokenTreeInput,
  opts: ApplyPatchOptions = {},
): ApplyPatchResult {
  const { selector = ':root', layer = false, policy: trustOrOptions = DEFAULT_TENANT_TRUST } = opts
  const policy = resolveTenantPatchPolicy(trustOrOptions)
  assertSafeSelector(selector, 'selector')
  if (layer !== false) assertSafeLayerName(layer, 'layer')

  const vars = resolveTouchedVars(base, patch, policy)
  const varsFrozen = Object.freeze(vars) as Readonly<Record<CssVarName, string>>
  return Object.freeze({ vars: varsFrozen, css: serializeVars(varsFrozen, selector, layer) })
}

/** `.css` convenience wrapper over {@link applyThemePatch}. */
export function serializeThemePatch(
  base: ResolvedTheme,
  patch: TokenTreeInput,
  opts: SerializePatchOptions = {},
): string {
  return applyThemePatch(base, patch, opts).css
}

function copyOrderedVars(source: Readonly<Record<string, string>>): Record<CssVarName, string> {
  const out: Record<string, string> = {}
  for (const name of Object.getOwnPropertyNames(source)) {
    Object.defineProperty(out, name, {
      value: source[name]!,
      writable: true,
      enumerable: true,
      configurable: true,
    })
  }
  return out as Record<CssVarName, string>
}

function freezeVars(vars: Readonly<Record<string, string>>): Readonly<Record<CssVarName, string>> {
  return Object.freeze(copyOrderedVars(vars))
}

function buildThemeOverrides(
  base: ResolvedTheme,
  libTokens: readonly ResolvedToken[],
  tenantDelta: Readonly<Record<CssVarName, string>>,
): Record<CssVarName, string> {
  const combined: Record<string, string> = {}
  const touchedTargets = new Set<string>()
  for (const token of libTokens) {
    assertSafeCustomPropertyName(token.varName, `CSS variable "${token.varName}"`)
    assertSafeDeclarationValue(token.value, `Value of "${token.varName}"`)
    Object.defineProperty(combined, token.varName, {
      value: token.value,
      writable: true,
      enumerable: true,
      configurable: true,
    })
    touchedTargets.add(token.varName)
  }
  for (const name of Object.getOwnPropertyNames(tenantDelta)) {
    const val = tenantDelta[name as CssVarName]!
    Object.defineProperty(combined, name, {
      value: val,
      writable: true,
      enumerable: true,
      configurable: true,
    })
    touchedTargets.add(name)
  }
  for (const { alias, target } of base.aliases) {
    if (touchedTargets.has(target) && !Object.hasOwn(combined, alias)) {
      Object.defineProperty(combined, alias, {
        value: `var(${target})`,
        writable: true,
        enumerable: true,
        configurable: true,
      })
    }
  }
  return combined as Record<CssVarName, string>
}

/**
 * Multi-tenant theme composer enforcing strict precedence:
 * **Library base → Tenant base → Library theme override → Tenant theme override**.
 * Empty theme scopes are omitted cleanly from both maps and serialized CSS.
 */
export function composeTenantTheme(
  base: ResolvedTheme,
  tenant: TenantThemePatch = {},
  opts: ComposeTenantOptions = {},
): ComposeTenantResult {
  const {
    selector = ':root',
    themeAttribute = 'data-theme',
    layer = false,
    policy: trustOrOptions = DEFAULT_TENANT_TRUST,
  } = opts
  const policy = resolveTenantPatchPolicy(trustOrOptions)
  assertSafeSelector(selector, 'selector')
  assertSafeThemeAttribute(themeAttribute, 'themeAttribute')
  if (layer !== false) assertSafeLayerName(layer, 'layer')
  validateBaseVarsSafety(base)

  const tenantBaseDelta =
    tenant.base !== undefined
      ? resolveTouchedVars(base, tenant.base, policy)
      : ({} as Record<CssVarName, string>)

  const effectiveBase = copyOrderedVars(base.vars)
  for (const name of Object.getOwnPropertyNames(tenantBaseDelta)) {
    Object.defineProperty(effectiveBase, name, {
      value: tenantBaseDelta[name as CssVarName]!,
      writable: true,
      enumerable: true,
      configurable: true,
    })
  }
  const frozenBase = Object.freeze(effectiveBase) as Readonly<Record<CssVarName, string>>

  const rawTenantThemes = tenant.themes ?? {}
  for (const name of Object.getOwnPropertyNames(rawTenantThemes)) {
    if (isUnsafeKey(name)) {
      throw new ThemeplyError('UNSAFE_PATH', `Tenant theme name "${name}" is reserved and not allowed`)
    }
    assertSafeAttributeValue(name, 'Theme name')
    if (!Object.hasOwn(base.themes, name)) {
      const sub = rawTenantThemes[name]
      if (sub !== undefined && Object.getOwnPropertyNames(sub).length > 0) {
        throw new ThemeplyError('UNKNOWN_PATH', `Tenant patch targets unknown theme "${name}"`, {
          path: [name],
        })
      }
    }
  }

  const allThemeNames = new Set<string>([
    ...Object.getOwnPropertyNames(base.themes),
    ...Object.getOwnPropertyNames(rawTenantThemes),
  ])
  const sortedNames = [...allThemeNames].sort(compareCodeUnit)

  const themesOut: Record<string, Readonly<Record<CssVarName, string>>> = {}
  const resolvedThemesOut: Record<string, Readonly<Record<CssVarName, string>>> = {}
  const blocks: string[] = []
  const selIndent = layer !== false ? '  ' : ''
  const varIndent = layer !== false ? '    ' : '  '

  if (Object.getOwnPropertyNames(tenantBaseDelta).length > 0) {
    const lines = Object.getOwnPropertyNames(tenantBaseDelta).map(
      (name) => `${varIndent}${name}: ${tenantBaseDelta[name as CssVarName]!};`,
    )
    blocks.push(`${selIndent}${selector} {\n${lines.join('\n')}\n${selIndent}}`)
  }

  for (const themeName of sortedNames) {
    assertSafeAttributeValue(themeName, 'Theme name')
    const libTokens = Object.hasOwn(base.themes, themeName) ? base.themes[themeName]! : []
    const tenantPatchNode = Object.hasOwn(rawTenantThemes, themeName) ? rawTenantThemes[themeName] : undefined
    const tenantThemeDelta =
      tenantPatchNode !== undefined
        ? resolveTouchedVars(base, tenantPatchNode, policy)
        : ({} as Record<CssVarName, string>)

    const overrides = buildThemeOverrides(base, libTokens, tenantThemeDelta)
    if (Object.getOwnPropertyNames(overrides).length === 0) continue

    const frozenOverrides = freezeVars(overrides)
    Object.defineProperty(themesOut, themeName, {
      value: frozenOverrides,
      writable: true,
      enumerable: true,
      configurable: true,
    })

    const resolvedScope = copyOrderedVars(frozenBase)
    for (const name of Object.getOwnPropertyNames(frozenOverrides)) {
      Object.defineProperty(resolvedScope, name, {
        value: frozenOverrides[name as CssVarName]!,
        writable: true,
        enumerable: true,
        configurable: true,
      })
    }
    Object.defineProperty(resolvedThemesOut, themeName, {
      value: Object.freeze(resolvedScope),
      writable: true,
      enumerable: true,
      configurable: true,
    })

    const lines = Object.getOwnPropertyNames(frozenOverrides).map(
      (name) => `${varIndent}${name}: ${frozenOverrides[name as CssVarName]!};`,
    )
    const themeSel = selector === ':root' ? `[${themeAttribute}="${themeName}"]` : `${selector}[${themeAttribute}="${themeName}"]`
    blocks.push(`${selIndent}${themeSel} {\n${lines.join('\n')}\n${selIndent}}`)
  }

  let css = ''
  if (blocks.length > 0) {
    css = layer !== false ? `@layer ${layer} {\n${blocks.join('\n')}\n}\n` : `${blocks.join('\n')}\n`
  }

  return Object.freeze({
    base: frozenBase,
    themes: Object.freeze(themesOut),
    resolvedThemes: Object.freeze(resolvedThemesOut),
    css,
  })
}

/** Layered tenant patch applicator accepting `{ base?, themes? }` overrides cleanly. */
export function applyTenantThemePatch(
  base: ResolvedTheme,
  patch: TenantThemePatch,
  opts: ComposeTenantOptions = {},
): ComposeTenantResult {
  return composeTenantTheme(base, patch, opts)
}
