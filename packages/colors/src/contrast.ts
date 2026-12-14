import { contrastAPCA as contrastApcaColorjs } from 'colorjs.io/fn'

import { flattenAlphaToSrgb } from './internal/colorjs-spaces'
import {
  WCAG22_AA_LARGE_TEXT_RATIO,
  WCAG22_AA_NON_TEXT_RATIO,
  WCAG22_AA_NORMAL_TEXT_RATIO,
  evaluateWcag22Policy,
  type Wcag22ContrastResult,
  type Wcag22Level,
} from './wcag22'

export type ContrastUsage = 'body' | 'text' | 'large' | 'non-text'

/** Minimum |Lc| thresholds by usage role (APCA advisory): body 75, text 60, large/non-text 45. */
export const LC_THRESHOLDS: Readonly<Record<ContrastUsage, number>> = {
  body: 75,
  text: 60,
  large: 45,
  'non-text': 45,
}

export interface ContrastOptions {
  /**
   * Opaque backdrop beneath a semi-transparent `bg` (typically `--color-bg-page`).
   * Required when `bg` has alpha < 1 — otherwise throws `ColorsError('ALPHA_NEEDS_BASE')`.
   */
  readonly base?: string | undefined
}

/**
 * Signed APCA Lc contrast (`fg` over `bg`). Negative values indicate light-on-dark polarity;
 * compare magnitudes via `Math.abs(lc)`.
 *
 * @throws {ColorsError} code `BAD_COLOR` on unparseable colors (fail-closed).
 * @throws {ColorsError} code `ALPHA_NEEDS_BASE` on semi-transparent `bg` without `opts.base`.
 */
export function contrastAPCA(fg: string, bg: string, opts?: ContrastOptions): number {
  const { bgOpaque, fgOpaque } = flattenAlphaToSrgb(fg, bg, opts?.base)
  return contrastApcaColorjs(bgOpaque, fgOpaque)
}

export interface ContrastPair {
  readonly fg: string
  readonly bg: string
  readonly usage: ContrastUsage
  /** Human-readable label for reporting (e.g. 'text/bg.page'). */
  readonly label?: string | undefined
  /** Opaque backdrop beneath semi-transparent `bg`, forwarded to contrast evaluators. */
  readonly base?: string | undefined
  /** Optional WCAG 2.2 conformance level (`'AA'` default or `'AAA'`). */
  readonly level?: Wcag22Level | undefined
}

export interface ContrastReport {
  readonly pair: ContrastPair
  readonly lc: number
  readonly required: number
  readonly pass: boolean
}

export interface WcagContrastReport {
  readonly pair: ContrastPair
  readonly result: Wcag22ContrastResult
}

export interface ContrastCheckResult {
  /** Normative WCAG 2.2 AA gate (fails closed on failed, indeterminate, or zero checked pairs). */
  readonly pass: boolean
  /** APCA advisory channel — does not drive `pass`. */
  readonly apcaPass: boolean
  /** Count of color pairs successfully evaluated against concrete colors. */
  readonly checked: number
  /** Count of semantic pairs skipped because a token was absent from the lookup. */
  readonly skipped: number
  /** Count of evaluated pairs whose contrast could not be resolved (gradient, non-solid, unparseable, missing backdrop). */
  readonly indeterminate: number
  /** Total unevaluated pairs (`skipped + indeterminate`). */
  readonly unchecked: number
  /** Evaluated coverage fraction in `[0, 1]` (`checked / (checked + unchecked)`, or `0` when empty). */
  readonly coverage: number
  readonly wcagReports: readonly WcagContrastReport[]
  readonly reports: readonly ContrastReport[]
}

export interface CheckThemeContrastOptions {
  /** Optional custom-property prefix (e.g. `'acme'` resolves `--acme-color-text`). */
  readonly prefix?: string | undefined
  /** Optional semantic pair specification override; defaults to `SEMANTIC_CONTRAST_PAIRS`. */
  readonly pairs?: readonly SemanticPairSpec[] | undefined
  /** Normative WCAG 2.2 level (`'AA'` default or `'AAA'`). */
  readonly level?: Wcag22Level | undefined
}

function wcagPolicyForUsage(
  usage: ContrastUsage,
  level: Wcag22Level = 'AA',
): { kind: 'wcag22-text'; context: { level: Wcag22Level; size: 'normal' | 'large' } } | { kind: 'wcag22-non-text' } {
  if (usage === 'non-text') return { kind: 'wcag22-non-text' }
  if (usage === 'large') return { kind: 'wcag22-text', context: { level, size: 'large' } }
  return { kind: 'wcag22-text', context: { level, size: 'normal' } }
}

function summarizeContrastResults(
  wcagReports: readonly WcagContrastReport[],
  reports: readonly ContrastReport[],
  skipped: number,
): ContrastCheckResult {
  const indeterminate = wcagReports.filter((r) => r.result.status === 'indeterminate').length
  const checked = wcagReports.length - indeterminate
  const unchecked = skipped + indeterminate
  const total = checked + unchecked
  const coverage = total === 0 ? 0 : checked / total
  const pass = checked > 0 && indeterminate === 0 && wcagReports.every((r) => r.result.status === 'pass')
  const apcaPass = checked > 0 && indeterminate === 0 && reports.every((r) => r.pass)

  return {
    pass,
    apcaPass,
    checked,
    skipped,
    indeterminate,
    unchecked,
    coverage,
    wcagReports,
    reports,
  }
}

/**
 * Evaluates a batch of foreground/background pairs against normative WCAG 2.2 AA and advisory APCA.
 * Never throws on unparseable, gradient, or non-solid inputs — surfaces them as `status: 'indeterminate'`
 * with `pass: false` (fail-closed) and exact coverage telemetry.
 */
export function checkContrast(pairs: readonly ContrastPair[]): ContrastCheckResult {
  const wcagReports = pairs.map((pair): WcagContrastReport => {
    const policy = wcagPolicyForUsage(pair.usage, pair.level)
    const result = evaluateWcag22Policy(pair.fg, pair.bg, policy, { base: pair.base })
    return { pair, result }
  })

  const reports = pairs.map((pair, idx): ContrastReport => {
    const required = LC_THRESHOLDS[pair.usage]
    const wcagResult = wcagReports[idx]!.result
    if (wcagResult.status === 'indeterminate') {
      return { pair, lc: Number.NaN, required, pass: false }
    }
    const lc = contrastAPCA(pair.fg, pair.bg, { base: pair.base })
    return { pair, lc, required, pass: Number.isFinite(lc) && Math.abs(lc) >= required }
  })

  return summarizeContrastResults(wcagReports, reports, 0)
}

export const WCAG_THRESHOLDS: Readonly<Record<ContrastUsage, number>> = {
  body: WCAG22_AA_NORMAL_TEXT_RATIO,
  text: WCAG22_AA_NORMAL_TEXT_RATIO,
  large: WCAG22_AA_LARGE_TEXT_RATIO,
  'non-text': WCAG22_AA_NON_TEXT_RATIO,
}

/** Semantic contrast pair specification referencing CSS custom property names. */
export interface SemanticPairSpec {
  readonly fg: `--${string}`
  readonly bg: `--${string}`
  readonly usage: ContrastUsage
  readonly label: string
}

/** Canonical semantic contrast pairs verified for Themeply themes. */
export const SEMANTIC_CONTRAST_PAIRS: readonly SemanticPairSpec[] = [
  { fg: '--color-text', bg: '--color-bg-page', usage: 'body', label: 'text/bg.page' },
  { fg: '--color-text', bg: '--color-bg-subtle', usage: 'body', label: 'text/bg.subtle' },
  { fg: '--color-text', bg: '--color-bg-elevated', usage: 'body', label: 'text/bg.elevated' },
  { fg: '--color-text-muted', bg: '--color-bg-page', usage: 'text', label: 'textMuted/bg.page' },
  { fg: '--color-text-muted', bg: '--color-bg-subtle', usage: 'text', label: 'textMuted/bg.subtle' },
  { fg: '--color-text-muted', bg: '--color-bg-elevated', usage: 'text', label: 'textMuted/bg.elevated' },
  { fg: '--color-link', bg: '--color-bg-page', usage: 'body', label: 'link/bg.page' },
  { fg: '--color-link', bg: '--color-bg-subtle', usage: 'body', label: 'link/bg.subtle' },
  { fg: '--color-link-hover', bg: '--color-bg-page', usage: 'body', label: 'linkHover/bg.page' },
  { fg: '--color-on-primary', bg: '--color-action-primary', usage: 'text', label: 'onPrimary/action.primary' },
  {
    fg: '--color-on-primary',
    bg: '--color-action-primary-hover',
    usage: 'text',
    label: 'onPrimary/action.primaryHover',
  },
  { fg: '--color-focus-ring', bg: '--color-bg-page', usage: 'non-text', label: 'focusRing/bg.page' },
  { fg: '--color-focus-ring', bg: '--color-bg-subtle', usage: 'non-text', label: 'focusRing/bg.subtle' },
  { fg: '--color-focus-ring', bg: '--color-bg-elevated', usage: 'non-text', label: 'focusRing/bg.elevated' },
] as const

function normalizePrefix(prefix: string | undefined): string {
  if (!prefix) return ''
  return prefix.trim().replace(/^-+|-+$/g, '')
}

function applyPrefix(varName: `--${string}`, normalizedPrefix: string): `--${string}` {
  if (!normalizedPrefix) return varName
  return `--${normalizedPrefix}-${varName.slice(2)}`
}

/**
 * Evaluates semantic contrast pairs against a flat resolved variable map for a single theme.
 * Supports optional variable prefixing and custom pair tables while reporting skipped/unchecked counts.
 */
export function checkThemeContrast(
  lookup: Readonly<Record<string, string>>,
  opts?: CheckThemeContrastOptions,
): ContrastCheckResult {
  const normalizedPrefix = normalizePrefix(opts?.prefix)
  const specs = opts?.pairs ?? SEMANTIC_CONTRAST_PAIRS
  const baseKey = applyPrefix('--color-bg-page', normalizedPrefix)
  const base = Object.hasOwn(lookup, baseKey) ? lookup[baseKey] : undefined
  const pairs: ContrastPair[] = []
  let skipped = 0

  for (const spec of specs) {
    const fgKey = applyPrefix(spec.fg, normalizedPrefix)
    const bgKey = applyPrefix(spec.bg, normalizedPrefix)
    const fg = Object.hasOwn(lookup, fgKey) ? lookup[fgKey] : undefined
    const bg = Object.hasOwn(lookup, bgKey) ? lookup[bgKey] : undefined
    if (fg === undefined || bg === undefined) {
      skipped++
      continue
    }
    pairs.push({ fg, bg, usage: spec.usage, label: spec.label, base, ...(opts?.level !== undefined ? { level: opts.level } : {}) })
  }

  const evaluated = checkContrast(pairs)
  if (skipped === 0) return evaluated
  return summarizeContrastResults(evaluated.wcagReports, evaluated.reports, skipped)
}
