/**
 * Runtime applier (P1.6): writes resolved CSS custom properties onto DOM targets and tracks
 * ownership cleanly via {@link createStyleApplier}.
 */

import { assertSafeCustomPropertyName, assertSafeDeclarationValue } from './css-safety'
import { ThemeplyError } from './errors'
import type { ResolvedTheme, ResolvedToken } from './types'

/** Structural minimum of a DOM element the applier writes to. */
export interface ElementLike {
  style: {
    setProperty(name: string, value: string): void
    removeProperty(name: string): string
  }
}

/** Diffing runtime handle owning only the custom properties written through it. */
export interface StyleApplier {
  apply(vars: Readonly<Record<string, string>>): void
  clear(): void
  dispose(): void
}

function isDev(): boolean {
  const env = (globalThis as { process?: { env?: Record<string, string | undefined> } }).process
    ?.env
  return env?.NODE_ENV !== 'production'
}

function patchedAliasEntries(
  resolved: ResolvedTheme,
  patchedVarNames: ReadonlySet<string>,
): [string, string][] {
  const out: [string, string][] = []
  for (const { alias, target } of resolved.aliases) {
    if (patchedVarNames.has(target)) out.push([alias, `var(${target})`])
  }
  return out
}

/**
 * Returns the variable dictionary to apply (`resolved.vars`, or a named theme's overrides +
 * dependent aliases). Returns a fresh copy safe to mutate.
 */
export function themeVars<TTheme extends string>(
  resolved: ResolvedTheme<TTheme>,
  theme?: NoInfer<TTheme>,
): Record<string, string> {
  if (theme === undefined) return { ...resolved.vars }

  if (!Object.hasOwn(resolved.themes, theme)) {
    const known = Object.keys(resolved.themes)
    throw new ThemeplyError(
      'UNKNOWN_PATH',
      `Unknown theme "${theme}"; known themes: ${known.length > 0 ? known.join(', ') : '(none)'}`,
    )
  }
  const patch: readonly ResolvedToken[] = resolved.themes[theme]
  const availableVars = new Set<string>(Object.getOwnPropertyNames(resolved.vars))
  for (const token of patch) availableVars.add(token.varName)

  const out: Record<string, string> = {}
  for (const token of patch) {
    out[token.varName] =
      token.ref !== undefined && availableVars.has(token.ref) ? `var(${token.ref})` : token.value
  }
  const patchedVarNames = new Set(patch.map((t) => t.varName))
  for (const [alias, value] of patchedAliasEntries(resolved, patchedVarNames)) out[alias] = value
  return out
}

function warnIfInvalid(name: string, value: string): void {
  try {
    assertSafeCustomPropertyName(name, 'applyTheme custom property')
  } catch (err) {
    console.warn(`[themeply] applyTheme: ${(err as Error).message}`)
  }
  if (value === '') {
    console.warn(`[themeply] applyTheme: value for "${name}" must be a non-empty string`)
    return
  }
  try {
    assertSafeDeclarationValue(value, `applyTheme value for "${name}"`)
  } catch (err) {
    console.warn(`[themeply] applyTheme: ${(err as Error).message}`)
  }
}

/** Writes the variables inline on `el` via `setProperty`, in key order. */
export function applyTheme(el: ElementLike, vars: Readonly<Record<string, string>>): void {
  const dev = isDev()
  for (const name of Object.getOwnPropertyNames(vars)) {
    const value = vars[name]!
    if (dev) warnIfInvalid(name, value)
    el.style.setProperty(name, value)
  }
}

/**
 * Creates a stateful style applier owning ONLY the custom properties written through it:
 * diffs subsequent `apply()` calls to remove stale owned variables without touching unrelated
 * inline styles, and cleans up everything on `clear()` / `dispose()`.
 */
export function createStyleApplier(target: ElementLike): StyleApplier {
  const owned = new Map<string, string>()
  let disposed = false

  return Object.freeze({
    apply(vars: Readonly<Record<string, string>>): void {
      if (disposed) return
      const dev = isDev()
      for (const prevName of owned.keys()) {
        if (!Object.hasOwn(vars, prevName)) {
          target.style.removeProperty(prevName)
          owned.delete(prevName)
        }
      }
      for (const name of Object.getOwnPropertyNames(vars)) {
        const value = vars[name]!
        if (dev) warnIfInvalid(name, value)
        if (owned.get(name) !== value) {
          target.style.setProperty(name, value)
          owned.set(name, value)
        }
      }
    },
    clear(): void {
      for (const name of owned.keys()) {
        target.style.removeProperty(name)
      }
      owned.clear()
    },
    dispose(): void {
      if (disposed) return
      disposed = true
      for (const name of owned.keys()) {
        target.style.removeProperty(name)
      }
      owned.clear()
    },
  })
}

/** Removes custom properties from `el` (`removeProperty`). */
export function clearTheme(el: ElementLike, names: readonly string[]): void
export function clearTheme(el: ElementLike, resolved: ResolvedTheme): void
export function clearTheme(el: ElementLike, arg: readonly string[] | ResolvedTheme): void {
  const names = Array.isArray(arg) ? arg : allVarNames(arg as ResolvedTheme)
  for (const name of names) el.style.removeProperty(name)
}

function allVarNames(resolved: ResolvedTheme): string[] {
  const seen = new Set<string>()
  const push = (name: string): void => {
    seen.add(name)
  }
  for (const token of resolved.tokens) push(token.varName)
  for (const { alias } of resolved.aliases) push(alias)
  for (const tokens of Object.values(resolved.themes)) {
    for (const token of tokens) push(token.varName)
  }
  return [...seen]
}
