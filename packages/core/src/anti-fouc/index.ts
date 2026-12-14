import { ThemeplyError } from '../errors'

/** Shared defaults between SSR/build-time anti-FOUC injection and runtime `@themeply/vue` state. */
export const DEFAULT_STORAGE_KEY = 'themeply-theme'
export const DEFAULT_ATTRIBUTE = 'data-theme'
export const DEFAULT_DARK_THEME = 'dark'
export const DEFAULT_LIGHT_THEME = 'light'
export const SYSTEM_PREFERENCE = 'system'

const ATTRIBUTE_RE = /^data-[a-z][a-z0-9-]*$/
const UNSAFE_SCRIPT_TOKEN_RE = /['"`<>\\\n\r\u2028\u2029]/

/**
 * Classifies whether `value` is a usable non-blank theme name without trimming whitespace.
 * Preserves whitespace-intact parity between the inline anti-FOUC IIFE and runtime initialization.
 */
export function asThemeName(value: unknown): string | undefined {
  return typeof value === 'string' && value.trim() !== '' ? value : undefined
}

export interface ResolveThemePreferenceInput {
  readonly stored?: unknown
  readonly default?: string | undefined
  readonly themes?: readonly string[] | undefined
  readonly systemDark: boolean
  readonly darkTheme?: string | undefined
  readonly lightTheme?: string | undefined
}

export interface ResolvedThemePreference {
  readonly preference: string
  readonly theme: string
}

/**
 * Shared preference -> active theme resolver used by both `@themeply/core/anti-fouc` and `@themeply/vue`.
 */
export function resolveThemePreference(input: ResolveThemePreferenceInput): ResolvedThemePreference {
  const darkTheme = input.darkTheme ?? DEFAULT_DARK_THEME
  const lightTheme = input.lightTheme ?? DEFAULT_LIGHT_THEME
  const defaultPref = asThemeName(input.default) ?? SYSTEM_PREFERENCE
  const storedRaw = asThemeName(input.stored)

  let storedValid = false
  if (storedRaw !== undefined) {
    if (input.themes === undefined) {
      storedValid = true
    } else {
      storedValid = storedRaw === SYSTEM_PREFERENCE || input.themes.includes(storedRaw)
    }
  }

  const preference = storedValid ? storedRaw! : defaultPref
  const theme =
    preference === SYSTEM_PREFERENCE ? (input.systemDark ? darkTheme : lightTheme) : preference

  return { preference, theme }
}

export interface ThemeInitScriptOptions {
  /** `localStorage` key, `'themeply-theme'` by default; `null` disables `localStorage` reads. */
  readonly storageKey?: string | null | undefined
  /** DOM attribute set on `<html>`, `'data-theme'` by default (must match `^data-[a-z][a-z0-9-]*$`). */
  readonly attribute?: string | undefined
  /** Theme name applied when OS prefers dark. Default `'dark'`. */
  readonly darkTheme?: string | undefined
  /** Theme name applied when OS prefers light. Default `'light'`. */
  readonly lightTheme?: string | undefined
  /** Fallback preference when nothing is persisted (`'system'` or theme name). Default `'system'`. */
  readonly default?: string | undefined
  /** Closed set of valid theme names. When specified, unknown persisted values are ignored. */
  readonly themes?: readonly string[] | undefined
}

function assertSafeScriptToken(value: string, label: string): void {
  if (UNSAFE_SCRIPT_TOKEN_RE.test(value)) {
    throw new ThemeplyError(
      'BAD_VALUE',
      `[themeply] themeInitScript: ${label} must not contain quotes, angle brackets, backslash or newlines: ${JSON.stringify(value)}`,
    )
  }
}

function escapeSingleQuotedLiteral(value: string): string {
  const encoded = value
    .replace(/&/g, '\\u0026')
    .replace(/</g, '\\u003c')
    .replace(/>/g, '\\u003e')
    .replace(/\u2028/g, '\\u2028')
    .replace(/\u2029/g, '\\u2029')
  return `'${encoded}'`
}

/**
 * Generates a single-statement deterministic anti-FOUC IIFE (without `<script>` wrapper).
 * Isolates `localStorage.getItem` errors so sandboxed/private browsers still resolve the fallback theme.
 */
export function themeInitScript(options: ThemeInitScriptOptions = {}): string {
  const storageKey = options.storageKey === undefined ? DEFAULT_STORAGE_KEY : options.storageKey
  const attribute = options.attribute ?? DEFAULT_ATTRIBUTE
  const darkTheme = options.darkTheme ?? DEFAULT_DARK_THEME
  const lightTheme = options.lightTheme ?? DEFAULT_LIGHT_THEME

  if (!ATTRIBUTE_RE.test(attribute)) {
    throw new ThemeplyError(
      'BAD_VALUE',
      `[themeply] themeInitScript: attribute must match /^data-[a-z][a-z0-9-]*$/, received ${JSON.stringify(attribute)}`,
    )
  }

  if (storageKey !== null) {
    assertSafeScriptToken(storageKey, 'storageKey')
  }
  assertSafeScriptToken(attribute, 'attribute')
  assertSafeScriptToken(darkTheme, 'darkTheme')
  assertSafeScriptToken(lightTheme, 'lightTheme')

  const defaultPreference = asThemeName(options.default) ?? SYSTEM_PREFERENCE
  assertSafeScriptToken(defaultPreference, 'default')

  let storedCheckExpr: string
  if (options.themes !== undefined) {
    const known = options.themes.filter((t) => asThemeName(t) !== undefined)
    for (const themeName of known) assertSafeScriptToken(themeName, 'themes')
    const serialized = known.map(escapeSingleQuotedLiteral).join(',')
    storedCheckExpr = `s&&(s==='${SYSTEM_PREFERENCE}'||[${serialized}].indexOf(s)!==-1)`
  } else {
    storedCheckExpr = 's'
  }

  const darkLit = escapeSingleQuotedLiteral(darkTheme)
  const lightLit = escapeSingleQuotedLiteral(lightTheme)
  const defaultLit = escapeSingleQuotedLiteral(defaultPreference)
  const attrLit = escapeSingleQuotedLiteral(attribute)

  const readStorage =
    storageKey === null
      ? `var r='';`
      : `var r='';try{r=localStorage.getItem(${escapeSingleQuotedLiteral(storageKey)})||''}catch(_){}`

  const resolveExpr = `p==='${SYSTEM_PREFERENCE}'?((typeof matchMedia==='function'&&matchMedia('(prefers-color-scheme: dark)').matches)?${darkLit}:${lightLit}):p`

  return `(function(){${readStorage}try{var e=document.documentElement,s=r.trim()?r:'',p=${storedCheckExpr}?s:${defaultLit},t=${resolveExpr};e.setAttribute(${attrLit},t)}catch(_){}})()`
}
