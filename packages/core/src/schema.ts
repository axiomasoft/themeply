/**
 * `tenantThemeSchema` (P6.2) — JSON Schema draft 2020-12 для sys-слоя патча тенанта, ВНЕШНИЙ
 * контракт (PHP/Flex*-сервер валидирует tenant-ввод ДО вызова `applyThemePatch`/
 * `serializeThemePatch`, P6.1 — defense-in-depth, ядро ревалидирует независимо). Схема — ДАННЫЕ
 * (plain object), не тянет ajv/json-schema-либу (`@themeply/core` остаётся zero-dep, D12).
 *
 * ЕДИНЫЙ источник `pattern`/allowed-типов — `patch-grammar.ts` (P6.1): хардкодить регэксп
 * здесь ВТОРОЙ раз запрещено, anti-drift тест (`schema.test.ts`) ловит расхождение схема↔ядро
 * (fail-closed, `R-16 §2`). Типы вне `ALLOWED_TENANT_TYPES` (shadow/gradient/cubicBezier) НЕ
 * попадают в `properties` — tenant физически не может их запросить схемой.
 */
import { canonicalPathKey } from './internal/collections'
import {
  ALLOWED_TENANT_TYPES,
  COLOR_PATTERN,
  DIMENSION_PATTERN,
  DURATION_PATTERN,
  FONT_FAMILY_PATTERN,
  FONT_WEIGHT_PATTERN,
  NUMBER_PATTERN,
  TEXT_LINE_HEIGHT_PATTERN,
} from './patch-grammar'
import {
  DEFAULT_TENANT_TRUST,
  isPathPatchable,
  RESERVED_PATCH_KEY_SET,
  resolveTenantPatchPolicy,
  tenantPatchKeySchema,
  type TenantPatchPolicy,
  type TenantPatchPolicyOptions,
  type TenantTrustLevel,
} from './patch-policy'
import type { ResolvedTheme, ResolvedToken, TokenType } from './types'

/** Один узел JSON Schema — либо группа (`object`), либо лист (per-type `pattern`/composite `text`). */
export type JsonSchemaNode = Readonly<Record<string, unknown>>

/** Форма, которую строит {@link tenantThemeSchema} (подмножество draft 2020-12, используемых ключей). */
export interface JsonSchema {
  readonly $schema: 'https://json-schema.org/draft/2020-12/schema'
  readonly type: 'object'
  readonly additionalProperties: false
  readonly properties: Readonly<Record<string, JsonSchemaNode>>
  readonly propertyNames: JsonSchemaNode
  readonly maxProperties: number
}

/** Options for {@link tenantThemeSchema}. `policy` defaults to `branding`; `trusted` is opt-in. */
export interface TenantSchemaOptions {
  readonly policy?: TenantTrustLevel | TenantPatchPolicyOptions | undefined
}

function numericLeafFor(type: 'number' | 'fontWeight'): JsonSchemaNode {
  switch (type) {
    case 'number':
      return { type: 'number', minimum: -9999.9999, maximum: 9999.9999, multipleOf: 0.0001 }
    case 'fontWeight':
      return { type: 'number', minimum: 1, maximum: 1000, multipleOf: 1 }
  }
}

function leafPatternFor(type: Exclude<TokenType, 'text'>): string {
  switch (type) {
    case 'color':
      return COLOR_PATTERN
    case 'dimension':
      return DIMENSION_PATTERN
    case 'number':
      return NUMBER_PATTERN
    case 'duration':
      return DURATION_PATTERN
    case 'fontWeight':
      return FONT_WEIGHT_PATTERN
    case 'fontFamily':
      return FONT_FAMILY_PATTERN
    default:
      // Недостижимо: вызывающий код фильтрует по ALLOWED_TENANT_TYPES ДО вызова
      // (shadow/gradient/cubicBezier сюда не попадают, 'text' обрабатывается отдельной веткой).
      throw new Error(`schema.ts: unexpected tenant type "${type}" (not in ALLOWED_TENANT_TYPES leaf set)`)
  }
}

function stringLeaf(pattern: string, maxLength: number): JsonSchemaNode {
  return { type: 'string', pattern, maxLength }
}

/** Строковый лист `{type:'string', pattern}` либо, для `number`/`fontWeight`, `anyOf` со
 *  string-веткой (та же `pattern`) и number-веткой ({@link numericLeafFor}) — см. докблок там же. */
function scalarLeafSchema(type: Exclude<TokenType, 'text'>, maxLength: number): JsonSchemaNode {
  const leaf = stringLeaf(leafPatternFor(type), maxLength)
  if (type === 'number' || type === 'fontWeight') {
    return { anyOf: [leaf, numericLeafFor(type)] }
  }
  return leaf
}

function groupSchema(
  properties: Record<string, JsonSchemaNode>,
  policy: TenantPatchPolicy,
): {
  type: 'object'
  additionalProperties: false
  properties: Record<string, JsonSchemaNode>
  propertyNames: JsonSchemaNode
  maxProperties: number
} {
  return {
    type: 'object',
    additionalProperties: false,
    properties,
    propertyNames: tenantPatchKeySchema(policy.bounds),
    maxProperties: policy.bounds.maxKeys,
  }
}

/** `text` — composite `{ size, lineHeight? }` matching base companion capability. */
function textLeafSchema(policy: TenantPatchPolicy, hasLineHeight: boolean): JsonSchemaNode {
  const { maxValueLength } = policy.bounds
  const textProps: Record<string, JsonSchemaNode> = {
    size: stringLeaf(DIMENSION_PATTERN, maxValueLength),
  }
  if (hasLineHeight) {
    textProps.lineHeight = {
      anyOf: [
        stringLeaf(TEXT_LINE_HEIGHT_PATTERN, maxValueLength),
        { type: 'number', minimum: 0, maximum: 99.999, multipleOf: 0.001 },
      ],
    }
  }
  return {
    ...groupSchema(textProps, policy),
    required: ['size'],
  }
}

/** Inserts `leaf` at nested `path` in `properties` using `Object.hasOwn` to avoid prototype collisions. */
function insertLeaf(
  root: Record<string, JsonSchemaNode>,
  path: readonly string[],
  leaf: JsonSchemaNode,
  policy: TenantPatchPolicy,
): void {
  let properties = root
  for (let i = 0; i < path.length - 1; i++) {
    const segment = path[i]!
    if (RESERVED_PATCH_KEY_SET.has(segment)) return
    const existing = Object.hasOwn(properties, segment)
      ? (properties[segment] as { properties: Record<string, JsonSchemaNode> })
      : undefined
    if (existing === undefined) {
      const group = groupSchema({}, policy)
      Object.defineProperty(properties, segment, {
        value: group,
        writable: true,
        enumerable: true,
        configurable: true,
      })
      properties = group.properties
    } else {
      properties = existing.properties
    }
  }
  const lastSegment = path[path.length - 1]!
  if (RESERVED_PATCH_KEY_SET.has(lastSegment)) return
  Object.defineProperty(properties, lastSegment, {
    value: leaf,
    writable: true,
    enumerable: true,
    configurable: true,
  })
}

export function tenantThemeSchema(base: ResolvedTheme, opts: TenantSchemaOptions = {}): JsonSchema {
  const policy = resolveTenantPatchPolicy(opts.policy ?? DEFAULT_TENANT_TRUST)
  const properties: Record<string, JsonSchemaNode> = {}
  const buckets = new Map<string, ResolvedToken[]>()

  for (const token of base.tokens) {
    const pk = canonicalPathKey(token.path)
    const bucket = buckets.get(pk)
    if (bucket) bucket.push(token)
    else buckets.set(pk, [token])
  }

  for (const tokens of buckets.values()) {
    const primary = tokens[0]!
    if (!ALLOWED_TENANT_TYPES.has(primary.type)) continue
    if (!isPathPatchable(primary.path, policy).ok) continue

    const leaf =
      primary.type === 'text'
        ? textLeafSchema(
            policy,
            tokens.some((t) => t.varName.endsWith('--line-height')),
          )
        : scalarLeafSchema(primary.type, policy.bounds.maxValueLength)
    insertLeaf(properties, primary.path, leaf, policy)
  }

  return {
    $schema: 'https://json-schema.org/draft/2020-12/schema',
    ...groupSchema(properties, policy),
  }
}
