import { ThemeplyError } from '@themeply/core'
import type { CssVarName, ResolvedTheme } from '@themeply/core'
import type { GlobalThemeOverrides } from 'naive-ui'
import { DERIVABLE_BASES, NAIVE_COMMON_MAP, type NaiveCommonKey } from './common-map'
import {
  ACCENT_INK_BUTTON_SUFFIXES,
  ACCENT_INK_SOURCE,
  ACCENT_INK_TARGETS,
  BUTTON_INK_STATES,
  PRIMARY_INK_TARGETS_BOTH_APPEARANCES,
  PRIMARY_INK_TARGETS_DARK_ONLY,
  STATUS_INK_SOURCES,
} from './ink-map'
import { deriveInteractionStates, toHexStrict } from './color'
import { mergeOverrides } from './merge'
import { canonicalTokenVarName } from './token-key'
import type { ToNaiveOptions } from './types'

interface LookupEntry {
  readonly value: string
  readonly reportedName: CssVarName
}

function buildLookup(
  resolved: ResolvedTheme,
  theme?: string,
  extraVars?: Readonly<Record<string, string>>,
): Map<CssVarName, LookupEntry> {
  if (theme !== undefined && !Object.hasOwn(resolved.themes, theme)) {
    const known = Object.keys(resolved.themes)
    throw new ThemeplyError(
      'UNKNOWN_PATH',
      `@themeply/naive: unknown theme "${theme}"; available themes: ${known.length > 0 ? known.join(', ') : '(none)'}`,
    )
  }

  const lookup = new Map<CssVarName, LookupEntry>()
  const varToCanonical = new Map<CssVarName, CssVarName>()
  for (const tok of resolved.tokens) {
    const canonical = canonicalTokenVarName(tok)
    varToCanonical.set(tok.varName, canonical)
    lookup.set(canonical, { value: tok.value, reportedName: tok.varName })
  }
  if (theme !== undefined) {
    const patch = resolved.themes[theme]!
    for (const tok of patch) {
      const canonical = canonicalTokenVarName(tok)
      varToCanonical.set(tok.varName, canonical)
      lookup.set(canonical, { value: tok.value, reportedName: tok.varName })
    }
  }
  if (extraVars !== undefined) {
    for (const rawName of Object.getOwnPropertyNames(extraVars)) {
      const val = extraVars[rawName]!
      const varName = rawName as CssVarName
      const canonical = varToCanonical.get(varName) ?? varName
      lookup.set(canonical, { value: val, reportedName: varName })
    }
  }
  return lookup
}

function setKey(common: Record<string, unknown>, key: NaiveCommonKey | readonly NaiveCommonKey[], value: unknown): void {
  if (Array.isArray(key)) {
    for (const k of key) common[k] = value
  } else {
    common[key as NaiveCommonKey] = value
  }
}

function setComponentKey(
  overrides: Record<string, Record<string, unknown>>,
  component: string,
  key: string,
  value: unknown,
): void {
  if (!Object.hasOwn(overrides, component)) overrides[component] = {}
  overrides[component]![key] = value
}

function appearanceOf(resolved: ResolvedTheme, opts?: ToNaiveOptions): 'light' | 'dark' {
  if (opts?.appearance) return opts.appearance
  if (opts?.theme !== undefined && Object.hasOwn(resolved.schemes, opts.theme)) {
    return resolved.schemes[opts.theme]!
  }
  if (opts?.theme === undefined && Object.hasOwn(resolved.schemes, 'base')) {
    return resolved.schemes.base!
  }
  return 'light'
}

/**
 * Builds Naive UI `GlobalThemeOverrides` from a resolved Themeply theme (prefix-agnostic).
 * Resolves roles via canonical token paths so custom CSS variable prefixes work identically.
 */
export function toNaive(resolved: ResolvedTheme, opts?: ToNaiveOptions): GlobalThemeOverrides {
  const lookup = buildLookup(resolved, opts?.theme, opts?.vars)
  const appearance = appearanceOf(resolved, opts)
  const common: Record<string, unknown> = {}
  const componentOverrides: Record<string, Record<string, unknown>> = {}
  const bad = new Map<string, string>()

  const color = (canonicalName: CssVarName): string | undefined => {
    const entry = lookup.get(canonicalName)
    if (entry === undefined) return undefined
    try {
      return toHexStrict(entry.value)
    } catch {
      bad.set(entry.reportedName, entry.value)
      return undefined
    }
  }

  for (const canonicalName of Object.keys(NAIVE_COMMON_MAP) as CssVarName[]) {
    const entry = NAIVE_COMMON_MAP[canonicalName]!
    const resolvedEntry = lookup.get(canonicalName)
    if (resolvedEntry === undefined) continue
    const value = entry.kind === 'color' ? color(canonicalName) : resolvedEntry.value
    if (value === undefined) continue
    setKey(common, entry.key, value)
  }

  for (const { base, hoverVar, pressedVar, supplVar, hoverKey, pressedKey, supplKey } of DERIVABLE_BASES) {
    if (!lookup.has(base)) continue
    const baseHex = color(base)
    if (baseHex === undefined) continue
    const hover = lookup.has(hoverVar) ? color(hoverVar) : undefined
    const pressed = lookup.has(pressedVar) ? color(pressedVar) : undefined
    const suppl = lookup.has(supplVar) ? color(supplVar) : undefined
    const derived = deriveInteractionStates({ base: baseHex, appearance, hover, pressed, suppl })
    common[hoverKey] = derived.hover
    common[pressedKey] = derived.pressed
    common[supplKey] = derived.suppl
  }

  // Expanded component geometry/surface defaults from Themeply tokens when present.
  const radiusMd = lookup.get('--radius-md')?.value
  if (radiusMd !== undefined) {
    setComponentKey(componentOverrides, 'Input', 'borderRadius', radiusMd)
  }
  const radiusLg = lookup.get('--radius-lg')?.value
  if (radiusLg !== undefined) {
    setComponentKey(componentOverrides, 'Card', 'borderRadius', radiusLg)
    setComponentKey(componentOverrides, 'Modal', 'borderRadius', radiusLg)
  }
  const radiusSm = lookup.get('--radius-sm')?.value
  if (radiusSm !== undefined) {
    setComponentKey(componentOverrides, 'Tag', 'borderRadius', radiusSm)
  }

  for (const { base, onRole, suffix } of STATUS_INK_SOURCES) {
    if (!lookup.has(base)) continue
    const onRoleGiven = onRole === '--color-on-primary' || lookup.has(onRole)
    const ink = onRoleGiven ? color(onRole) : color('--color-on-primary')
    if (ink === undefined) continue

    for (const state of BUTTON_INK_STATES) {
      setComponentKey(componentOverrides, 'Button', `textColor${state}${suffix}`, ink)
    }

    if (suffix !== 'Primary') continue
    for (const { component, key } of PRIMARY_INK_TARGETS_BOTH_APPEARANCES) {
      setComponentKey(componentOverrides, component, key, ink)
    }
    if (appearance === 'dark') {
      for (const { component, key } of PRIMARY_INK_TARGETS_DARK_ONLY) {
        setComponentKey(componentOverrides, component, key, ink)
      }
    }
  }

  const accentInk = color(ACCENT_INK_SOURCE)
  if (accentInk !== undefined) {
    for (const suffix of ACCENT_INK_BUTTON_SUFFIXES) {
      setComponentKey(componentOverrides, 'Button', `${suffix}Primary`, accentInk)
    }
    for (const { component, key } of ACCENT_INK_TARGETS) {
      setComponentKey(componentOverrides, component, key, accentInk)
    }
  }

  if (bad.size && (opts?.onInvalidColor ?? 'throw') === 'throw') {
    const lines = Array.from(bad, ([varName, raw]) => `${varName}: ${raw}`)
    throw new ThemeplyError(
      'BAD_COLOR',
      `@themeply/naive: ${bad.size} color role(s) are not literal colours — Naive/seemly cannot ` +
        `consume them:\n  ${lines.join('\n  ')}\n` +
        'Colours must be resolvable by colorjs.io (hex/rgb/hsl/oklch/…). ' +
        'var()/color-mix()/light-dark()/currentColor/relative-color/calc() are not supported by seemly.',
    )
  }

  return mergeOverrides({ common, ...componentOverrides } as GlobalThemeOverrides, opts?.overrides)
}
