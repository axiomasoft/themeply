/**
 * Single source of tenant-patch security policy (P0.3). Grammar (`patch-grammar.ts`),
 * JSON Schema (`schema.ts`) and runtime (`patch.ts`) consume this immutable table —
 * three allowlists are forbidden (drift = a hole).
 *
 * Trust levels: `branding` (default, narrowest public option) · `extended` · `trusted`
 * (`trusted` is opt-in owner configuration, never implicit).
 */

import { ThemeplyError } from './errors'
import { frozenSet } from './internal/collections'

export const TENANT_TRUST_LEVELS = ['branding', 'extended', 'trusted'] as const
export type TenantTrustLevel = (typeof TENANT_TRUST_LEVELS)[number]

/** Default public policy — the narrowest safe option. `trusted` requires explicit selection. */
export const DEFAULT_TENANT_TRUST: TenantTrustLevel = 'branding'

export interface TenantPatchBounds {
  /** Maximum object nesting from the patch root (root = 0). Rejected before deep recursion. */
  readonly maxDepth: number
  /** Maximum own-property count across the whole patch tree. */
  readonly maxKeys: number
  /** Maximum UTF-16 length of any string value (and of number-coerced strings). */
  readonly maxValueLength: number
  /** Maximum UTF-16 length of any object key. */
  readonly maxKeyLength: number
}

export interface TenantPatchPolicy {
  readonly trust: TenantTrustLevel
  readonly bounds: TenantPatchBounds
  readonly allowPrimitivePaths: boolean
  readonly allowInternalPaths: boolean
  /** Token-object references in a patch (JS API only). JSON tenants cannot send these. */
  readonly allowTokenReferences: boolean
  /** Optional allowlist of dotted token paths or prefixes overriding trust/primitive gates (internal paths stay guarded). */
  readonly allowPaths?: readonly string[] | undefined
  /** Optional denylist of dotted token paths or prefixes taking precedence over allowPaths and trust gates. */
  readonly denyPaths?: readonly string[] | undefined
}

export interface TenantPatchPolicyOptions {
  readonly trust?: TenantTrustLevel | undefined
  readonly allowPaths?: readonly string[] | undefined
  readonly denyPaths?: readonly string[] | undefined
}

function freezePolicy(policy: TenantPatchPolicy): TenantPatchPolicy {
  return Object.freeze({
    trust: policy.trust,
    bounds: Object.freeze({ ...policy.bounds }),
    allowPrimitivePaths: policy.allowPrimitivePaths,
    allowInternalPaths: policy.allowInternalPaths,
    allowTokenReferences: policy.allowTokenReferences,
    ...(policy.allowPaths !== undefined ? { allowPaths: Object.freeze([...policy.allowPaths]) } : {}),
    ...(policy.denyPaths !== undefined ? { denyPaths: Object.freeze([...policy.denyPaths]) } : {}),
  })
}

export const TENANT_PATCH_POLICIES: Readonly<Record<TenantTrustLevel, TenantPatchPolicy>> = Object.freeze({
  branding: freezePolicy({
    trust: 'branding',
    bounds: { maxDepth: 6, maxKeys: 48, maxValueLength: 128, maxKeyLength: 64 },
    allowPrimitivePaths: false,
    allowInternalPaths: false,
    allowTokenReferences: false,
  }),
  extended: freezePolicy({
    trust: 'extended',
    bounds: { maxDepth: 8, maxKeys: 128, maxValueLength: 256, maxKeyLength: 64 },
    allowPrimitivePaths: false,
    allowInternalPaths: false,
    allowTokenReferences: false,
  }),
  trusted: freezePolicy({
    trust: 'trusted',
    bounds: { maxDepth: 12, maxKeys: 512, maxValueLength: 1024, maxKeyLength: 64 },
    allowPrimitivePaths: true,
    allowInternalPaths: true,
    allowTokenReferences: true,
  }),
})

/** Prototype-pollution keys. Own JSON properties with these names are rejected at every depth. */
export const RESERVED_PATCH_KEYS = Object.freeze(['__proto__', 'constructor', 'prototype'] as const)
export const RESERVED_PATCH_KEY_SET: ReadonlySet<string> = frozenSet(RESERVED_PATCH_KEYS)

/**
 * Safe object-key alphabet for tenant JSON. Anchored with `(?![\\s\\S])` so JSON Schema
 * (PCRE `$`) and runtime (ECMA-262) reject a trailing newline the same way.
 */
export const TENANT_PATCH_KEY_PATTERN =
  '^(?!__proto__$|constructor$|prototype$)[A-Za-z0-9_-]{1,64}(?![\\s\\S])'

export const TENANT_PATCH_KEY_RE = new RegExp(TENANT_PATCH_KEY_PATTERN)

/** C0 + DEL + C1 + common bidi/format controls used in homoglyph / override attacks. */
// oxlint-disable-next-line no-control-regex -- matching control characters is the point
export const UNICODE_CONTROL_RE = /[\u0000-\u001F\u007F-\u009F\u200B-\u200F\u202A-\u202E\u2066-\u2069]/

/**
 * Semantic color roles tenants may brand. Palette shades (`color.forest.600`) are primitive
 * and stay owner-controlled until `trusted`.
 */
export const BRANDING_COLOR_ROLES: ReadonlySet<string> = frozenSet([
  'bg',
  'fg',
  'text',
  'action',
  'border',
  'fill',
  'surface',
  'accent',
  'muted',
  'logo',
  'brand',
  'status',
  'icon',
  'on',
  'feedback',
  'link',
  'focus',
  'overlay',
  'onPrimary',
  'onSecondary',
  'onAccent',
  'onSurface',
])

/** Groups branding may touch (semantic colors, fonts, radii, logos). */
export const BRANDING_GROUPS: ReadonlySet<string> = frozenSet(['color', 'font', 'fontWeight', 'radius', 'text'])

export const PRIMITIVE_GROUPS: ReadonlySet<string> = frozenSet(['ref', 'primitive', 'palette', 'internal'])

export function resolveTenantPatchPolicy(
  trustOrOptions: TenantTrustLevel | TenantPatchPolicyOptions = DEFAULT_TENANT_TRUST,
): TenantPatchPolicy {
  const trust =
    typeof trustOrOptions === 'string'
      ? trustOrOptions
      : (trustOrOptions.trust ?? DEFAULT_TENANT_TRUST)
  if (typeof trust !== 'string' || !Object.hasOwn(TENANT_PATCH_POLICIES, trust)) {
    throw new ThemeplyError('BAD_VALUE', `Unknown tenant trust policy "${String(trust)}"`)
  }
  const basePolicy = TENANT_PATCH_POLICIES[trust]
  if (typeof trustOrOptions === 'string') return basePolicy
  if (trustOrOptions.allowPaths === undefined && trustOrOptions.denyPaths === undefined) {
    return basePolicy
  }
  return freezePolicy({
    ...basePolicy,
    ...(trustOrOptions.allowPaths !== undefined ? { allowPaths: trustOrOptions.allowPaths } : {}),
    ...(trustOrOptions.denyPaths !== undefined ? { denyPaths: trustOrOptions.denyPaths } : {}),
  })
}

export function isReservedPatchKey(key: string): boolean {
  return RESERVED_PATCH_KEY_SET.has(key)
}

export function hasLoneSurrogate(value: string): boolean {
  for (let i = 0; i < value.length; i++) {
    const code = value.charCodeAt(i)
    if (code >= 0xd800 && code <= 0xdbff) {
      if (i + 1 >= value.length) return true
      const next = value.charCodeAt(i + 1)
      if (next < 0xdc00 || next > 0xdfff) return true
      i += 1
      continue
    }
    if (code >= 0xdc00 && code <= 0xdfff) return true
  }
  return false
}

export function isSafePatchKey(key: string, bounds: TenantPatchBounds): boolean {
  if (key.length === 0 || key.length > bounds.maxKeyLength) return false
  if (isReservedPatchKey(key)) return false
  if (UNICODE_CONTROL_RE.test(key) || hasLoneSurrogate(key)) return false
  return TENANT_PATCH_KEY_RE.test(key)
}

export type PatchValueSafety =
  | { ok: true }
  | { ok: false; reason: 'length' | 'unicode' | 'surrogate' }

export function inspectPatchValue(value: string, bounds: TenantPatchBounds): PatchValueSafety {
  if (value.length > bounds.maxValueLength) return { ok: false, reason: 'length' }
  if (hasLoneSurrogate(value)) return { ok: false, reason: 'surrogate' }
  if (UNICODE_CONTROL_RE.test(value)) return { ok: false, reason: 'unicode' }
  return { ok: true }
}

export function isInternalTokenPath(path: readonly string[]): boolean {
  return path.some((segment) => segment.startsWith('_') || segment === 'internal' || segment === 'private')
}

const SHADE_RE = /^\d{1,4}$/

function isColorRole(segment: string): boolean {
  return BRANDING_COLOR_ROLES.has(segment) || /^on[A-Z][A-Za-z0-9]*$/.test(segment)
}

/** Palette / primitive color path: `color.forest.600`, `ref.*`, `palette.*`. */
export function isPrimitiveTokenPath(path: readonly string[]): boolean {
  const group = path[0]
  if (group !== undefined && PRIMITIVE_GROUPS.has(group)) return true
  if (group === 'color' && path.length >= 3 && SHADE_RE.test(path[path.length - 1]!) && !isColorRole(path[1]!)) {
    return true
  }
  return false
}

export function isBrandingPath(path: readonly string[]): boolean {
  const group = path[0]
  if (group === undefined || !BRANDING_GROUPS.has(group)) return false
  if (group === 'color') {
    const role = path[1]
    if (role === undefined) return false
    return isColorRole(role)
  }
  return true
}

export type PatchPathDenial = 'internal' | 'primitive' | 'branding' | 'denied'

function matchesPathRuleList(dottedPath: string, rules: readonly string[] | undefined): boolean {
  if (rules === undefined || rules.length === 0) return false
  for (const rule of rules) {
    if (rule === '*') return true
    if (rule.endsWith('.*')) {
      const prefix = rule.slice(0, -2)
      if (dottedPath === prefix || dottedPath.startsWith(`${prefix}.`)) return true
    } else if (dottedPath === rule || dottedPath.startsWith(`${rule}.`)) {
      return true
    }
  }
  return false
}

/** Single canonical patchability predicate shared by both `applyThemePatch` and `tenantThemeSchema`. */
export function isPathPatchable(
  path: readonly string[],
  policy: TenantPatchPolicy,
): { ok: true } | { ok: false; reason: PatchPathDenial } {
  if (!policy.allowInternalPaths && isInternalTokenPath(path)) return { ok: false, reason: 'internal' }
  const dotted = path.join('.')
  if (matchesPathRuleList(dotted, policy.denyPaths)) return { ok: false, reason: 'denied' }
  const explicitlyAllowed = matchesPathRuleList(dotted, policy.allowPaths)
  if (!explicitlyAllowed && !policy.allowPrimitivePaths && isPrimitiveTokenPath(path)) {
    return { ok: false, reason: 'primitive' }
  }
  if (!explicitlyAllowed && policy.trust === 'branding' && !isBrandingPath(path)) {
    return { ok: false, reason: 'branding' }
  }
  return { ok: true }
}

export function inspectPatchPath(
  path: readonly string[],
  policy: TenantPatchPolicy,
): { ok: true } | { ok: false; reason: PatchPathDenial } {
  return isPathPatchable(path, policy)
}

/** JSON Schema `propertyNames` shared by every object node the tenant schema emits. */
export function tenantPatchKeySchema(bounds: TenantPatchBounds): Readonly<Record<string, unknown>> {
  return Object.freeze({
    type: 'string',
    minLength: 1,
    maxLength: bounds.maxKeyLength,
    pattern: TENANT_PATCH_KEY_PATTERN,
  })
}
