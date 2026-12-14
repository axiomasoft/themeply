/**
 * Авторский API пакета (P1.2): `defineTokens` / `defineTheme`.
 */

import { TOKEN_BRAND, isToken } from './types'
import { ThemeplyError } from './errors'
import {
  INTERNAL_UNSAFE_KEYS,
  canonicalPathKey,
  cloneImmutable,
  compareCodeUnit,
  deepFreeze,
  isTextStyleObject,
  isUnsafeKey,
  setOwnByPath,
} from './internal/collections'
import { walkTree } from './internal/walk'
import type {
  AutoComplete,
  GroupTokenType,
  SysPatch,
  SysTreeInput,
  ThemeDefinition,
  Token,
  TokenLeafInput,
  TokenTreeInput,
  TokenType,
  Tokenized,
  TokenizedSys,
  WellKnownGroupTypes,
  WellKnownSys,
} from './types'

/** Имя корневой группы токенов: известные well-known + любая своя строка. */
export type GroupName = AutoComplete<keyof WellKnownSys & string>

const GROUP_TYPE_MAP = {
  color: 'color',
  space: 'dimension',
  radius: 'dimension',
  text: 'text',
  font: 'fontFamily',
  fontWeight: 'fontWeight',
  tracking: 'dimension',
  leading: 'number',
  shadow: 'shadow',
  gradient: 'gradient',
  z: 'number',
  ease: 'cubicBezier',
  duration: 'duration',
  breakpoint: 'dimension',
} as const satisfies WellKnownGroupTypes

type _GroupTableCoversWellKnownSys = [keyof WellKnownSys] extends [keyof WellKnownGroupTypes]
  ? [keyof WellKnownGroupTypes] extends [keyof WellKnownSys]
    ? true
    : never
  : never
const _groupTableCoversWellKnownSys: _GroupTableCoversWellKnownSys = true
void _groupTableCoversWellKnownSys

const GROUP_TYPES: Readonly<Record<string, TokenType>> = GROUP_TYPE_MAP

const CSS_NUMBER = String.raw`[+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:e[+-]?\d+)?`

const LENGTH_UNITS =
  'px|rem|em|ex|ch|cap|ic|lh|rlh|vw|vh|vi|vb|vmin|vmax|svw|svh|lvw|lvh|dvw|dvh|' +
  'cqw|cqh|cqi|cqb|cqmin|cqmax|cm|mm|q|in|pt|pc|%'

const DIMENSION_RE = new RegExp(`^${CSS_NUMBER}(?:${LENGTH_UNITS})$`, 'i')
const DURATION_RE = new RegExp(`^${CSS_NUMBER}m?s$`, 'i')
const COLOR_RE =
  /^(?:#(?:[\da-f]{3,4}|[\da-f]{6}|[\da-f]{8})|(?:rgba?|hsla?|hwb|lab|lch|oklab|oklch|color|color-mix|light-dark)\(.*\))$/i

function looksLikeColor(s: string): boolean {
  if (!COLOR_RE.test(s)) return false
  if (s.startsWith('#')) return true
  let depth = 0
  for (let i = s.indexOf('('); i < s.length; i++) {
    if (s[i] === '(') depth++
    if (s[i] === ')') depth--
    if (depth === 0) return i === s.length - 1
  }
  return false
}

const CUBIC_BEZIER_RE = /^cubic-bezier\(\s*[^)]+\s*\)$/i
const GRADIENT_RE = /^(?:repeating-)?(?:linear|radial|conic)-gradient\(\s*[\s\S]+\s*\)$/i

function inferByValue(value: TokenLeafInput, path: readonly string[]): TokenType {
  if (isTextStyleObject(value)) return 'text'
  if (typeof value === 'number') return 'number'
  if (typeof value === 'string') {
    const trimmed = value.trim()
    if (looksLikeColor(trimmed)) return 'color'
    if (DIMENSION_RE.test(trimmed)) return 'dimension'
    if (DURATION_RE.test(trimmed)) return 'duration'
    if (CUBIC_BEZIER_RE.test(trimmed)) return 'cubicBezier'
    if (GRADIENT_RE.test(trimmed)) return 'gradient'
  }
  console.warn(
    `[themeply] cannot infer token type for ${path.join('.')}, defaulting to dimension`,
  )
  return 'dimension'
}

function inferTokenType(group: string, value: TokenLeafInput, path: readonly string[]): TokenType {
  if (Object.hasOwn(GROUP_TYPES, group)) return GROUP_TYPES[group]!
  if (isToken(value)) return value.type
  return inferByValue(value, path)
}

function describeInvalidLeaf(value: unknown): string {
  if (value === null) return 'null'
  if (typeof value === 'number') return String(value)
  if (typeof value === 'object') return 'an object that is neither a Token nor { size, lineHeight? }'
  return typeof value === 'string' ? JSON.stringify(value) : typeof value
}

function assertValidLeaf(value: unknown, path: readonly string[], context: string): asserts value is TokenLeafInput {
  if (typeof value === 'object' && value !== null && isTextStyleObject(value)) {
    const lineHeight: unknown = value.lineHeight
    if (
      lineHeight !== undefined &&
      typeof lineHeight !== 'string' &&
      !(typeof lineHeight === 'number' && Number.isFinite(lineHeight))
    ) {
      throw new ThemeplyError(
        'BAD_VALUE',
        `${context} '${path.join('.')}.lineHeight' must be a string or finite number`,
      )
    }
  }
  const valid =
    typeof value === 'string' ||
    (typeof value === 'number' && Number.isFinite(value)) ||
    isToken(value) ||
    isTextStyleObject(value)
  if (valid) return
  throw new ThemeplyError(
    'BAD_VALUE',
    `${context} '${path.join('.')}' has invalid value ${describeInvalidLeaf(value)}: expected a string, ` +
      'a finite number, a text style { size, lineHeight? } or a Token reference' +
      (value === undefined ? ' (is it a reference to a token that does not exist?)' : ''),
  )
}

function makeToken(
  group: string,
  path: string[],
  value: TokenLeafInput,
  typeOverrides?: ReadonlyMap<string, TokenType>,
): Token {
  assertValidLeaf(value, path, 'Token')
  const frozenPath = Object.freeze([...path]) as readonly string[]
  const frozenValue = isTextStyleObject(value) ? Object.freeze({ ...value }) : value
  const override = typeOverrides?.get(canonicalPathKey(path))
  return Object.freeze({
    [TOKEN_BRAND]: true as const,
    type: override ?? inferTokenType(group, value, path),
    path: frozenPath,
    value: frozenValue,
  }) as Token
}

/** Reserved prototype-pollution keys. */
export const UNSAFE_KEYS: ReadonlySet<string> = INTERNAL_UNSAFE_KEYS

function assertSafeKeySegment(key: string, label: string, path: readonly string[] = [key]): void {
  if (isUnsafeKey(key)) {
    throw new ThemeplyError(
      'UNSAFE_PATH',
      `${label} "${key}" is reserved and not allowed (path: ${path.join('.')})`,
      { path },
    )
  }
}

function wrapTokenGroup(
  group: string,
  tree: TokenTreeInput,
  typeOverrides?: ReadonlyMap<string, TokenType>,
): Record<string, unknown> {
  assertSafeKeySegment(group, 'Token group')
  if (typeof tree !== 'object' || tree === null || Array.isArray(tree) || isToken(tree)) {
    throw new ThemeplyError('BAD_VALUE', `Token group '${group}' must be a plain object tree`)
  }
  const root: Record<string, unknown> = {}
  for (const { path, value } of walkTree(tree)) {
    const token = makeToken(group, [group, ...path], value, typeOverrides)
    setOwnByPath(root, path, token)
  }
  deepFreeze(root)
  return root
}

/**
 * Wraps every leaf of a token tree in a frozen branded {@link Token} carrying the full
 * path `[group, ...keys]`.
 */
export function defineTokens<const T extends TokenTreeInput, const G extends GroupName = GroupName>(
  group: G,
  tree: T,
): Tokenized<T, GroupTokenType<G>> {
  return wrapTokenGroup(group, tree) as unknown as Tokenized<T, GroupTokenType<G>>
}

/** Configuration for {@link defineTheme}. */
export interface ThemeConfig<TSys extends SysTreeInput, TTheme extends string = string> {
  /** Base sys-contract: the full set of tokens every theme shares. */
  base: TSys
  /** Named partial patches; each key must exist in `base` (checked at runtime). */
  themes?: Record<TTheme, SysPatch<TSys>> | undefined
  /**
   * Overrides the color-scheme convention (P-D16); a theme named `dark` defaults to `dark`.
   */
  schemes?: Partial<Record<NoInfer<TTheme> | 'base', 'light' | 'dark'>> | undefined
}

/** Internal builder supporting explicit token type overrides (used by `fromDTCG`). */
export function defineThemeInternal<const TSys extends SysTreeInput, const TTheme extends string = string>(
  config: ThemeConfig<TSys, TTheme>,
  typeOverrides?: ReadonlyMap<string, TokenType>,
): ThemeDefinition<TSys, TTheme> {
  const sys: Record<string, unknown> = {}
  for (const group of Object.getOwnPropertyNames(config.base)) {
    assertSafeKeySegment(group, 'Token group')
    const subtree = (config.base as Record<string, unknown>)[group]
    if (subtree === undefined) continue
    Object.defineProperty(sys, group, {
      value: wrapTokenGroup(group, subtree as TokenTreeInput, typeOverrides),
      writable: true,
      enumerable: true,
      configurable: true,
    })
  }
  Object.freeze(sys)

  const rawThemes = (config.themes ?? {}) as Record<string, SysPatch<TSys>>
  const frozenThemes: Record<string, SysPatch<TSys>> = {}
  for (const themeName of Object.getOwnPropertyNames(rawThemes)) {
    assertSafeKeySegment(themeName, 'Theme name')
    const patch = rawThemes[themeName]!
    validatePatchPaths(patch as TokenTreeInput, sys, themeName)
    Object.defineProperty(frozenThemes, themeName, {
      value: cloneImmutable(patch) as SysPatch<TSys>,
      writable: true,
      enumerable: true,
      configurable: true,
    })
  }
  Object.freeze(frozenThemes)

  const schemes: Record<string, 'light' | 'dark'> = {}
  if (config.schemes !== undefined) {
    for (const name of Object.getOwnPropertyNames(config.schemes)) {
      assertSafeKeySegment(name, 'Scheme key')
      const val = (config.schemes as Record<string, 'light' | 'dark' | undefined>)[name]
      if (val !== undefined) {
        Object.defineProperty(schemes, name, {
          value: val,
          writable: true,
          enumerable: true,
          configurable: true,
        })
      }
    }
  }
  if (Object.hasOwn(frozenThemes, 'dark') && !Object.hasOwn(schemes, 'dark')) {
    Object.defineProperty(schemes, 'dark', {
      value: 'dark',
      writable: true,
      enumerable: true,
      configurable: true,
    })
  }
  Object.freeze(schemes)

  return Object.freeze({
    sys: sys as unknown as TokenizedSys<TSys>,
    themes: frozenThemes as Readonly<Record<TTheme, SysPatch<TSys>>>,
    schemes: Object.freeze(schemes),
  }) as ThemeDefinition<TSys, TTheme>
}

export function defineTheme<const TSys extends SysTreeInput = never>(
  config: ThemeConfig<NoInfer<TSys>>,
): ThemeDefinition<NoInfer<TSys>>
export function defineTheme<const TSys extends SysTreeInput, const TTheme extends string = never>(
  config: ThemeConfig<TSys, TTheme>,
): ThemeDefinition<TSys, TTheme>
export function defineTheme<const TSys extends SysTreeInput, const TTheme extends string = string>(
  config: ThemeConfig<TSys, TTheme>,
): ThemeDefinition<TSys, TTheme> {
  return defineThemeInternal(config)
}

/** Returns declared theme names in deterministic code-unit order without prototype keys. */
export function themeNames<TTheme extends string = string>(
  def: ThemeDefinition<SysTreeInput, TTheme>,
): readonly TTheme[] {
  return Object.freeze(Object.getOwnPropertyNames(def.themes).sort(compareCodeUnit)) as readonly TTheme[]
}

/**
 * Validates that every leaf path of a theme patch resolves to a leaf Token in wrapped `sys`
 * (never to a group/non-leaf subtree!).
 */
function validatePatchPaths(
  patch: TokenTreeInput,
  wrappedSys: Record<string, unknown>,
  themeName: string,
): void {
  for (const { path, value } of walkTree(patch)) {
    for (const seg of path) assertSafeKeySegment(seg, 'Token path segment', path)
    assertValidLeaf(value, path, `Theme "${themeName}" value`)
    let node: unknown = wrappedSys
    for (const key of path) {
      if (typeof node !== 'object' || node === null || isToken(node) || !Object.hasOwn(node, key)) {
        const validKeys =
          typeof node === 'object' && node !== null && !isToken(node) ? Object.keys(node) : []
        throw new ThemeplyError(
          'UNKNOWN_PATH',
          `Theme "${themeName}" patches unknown path "${path.join('.')}": ` +
            `key "${key}" does not exist in base. ` +
            `Valid keys at this level: ${validKeys.join(', ') || '(none)'}`,
          { path },
        )
      }
      node = (node as Record<string, unknown>)[key]
    }
    if (!isToken(node)) {
      const validKeys = typeof node === 'object' && node !== null ? Object.keys(node) : []
      throw new ThemeplyError(
        'UNKNOWN_PATH',
        `Theme "${themeName}" patches non-leaf group "${path.join('.')}" ` +
          `(valid child keys: ${validKeys.join(', ') || '(none)'})`,
        { path },
      )
    }
  }
}
