/**
 * Perceptual OKLCH contrast solver & tenant auto-remediation (`solveOnColor`, `ensureContrast`, `remediateThemeLookup`).
 */

import {
  LC_THRESHOLDS,
  SEMANTIC_CONTRAST_PAIRS,
  checkThemeContrast,
  contrastAPCA,
  type ContrastCheckResult,
  type ContrastUsage,
  type SemanticPairSpec,
} from './contrast'
import { ColorsError } from './errors'
import { colorToOklch, mapOklchToGamut, oklchToHex } from './internal/colorjs-spaces'
import {
  WCAG22_AA_LARGE_TEXT_RATIO,
  WCAG22_AA_NON_TEXT_RATIO,
  WCAG22_AA_NORMAL_TEXT_RATIO,
  WCAG22_AAA_LARGE_TEXT_RATIO,
  WCAG22_AAA_NORMAL_TEXT_RATIO,
  contrastWCAG22Ratio,
  type Wcag22Level,
} from './wcag22'

export interface SolveOnColorOptions {
  readonly level?: Wcag22Level | undefined
  readonly minLc?: number | undefined
  /** Blend subtle brand chroma into the selected light/dark ink. Default `true`. */
  readonly tint?: boolean | undefined
}

export interface EnsureContrastOptions {
  readonly level?: Wcag22Level | undefined
  readonly usage?: ContrastUsage | undefined
  readonly minLc?: number | undefined
  readonly base?: string | undefined
}

export interface RemediationAdjustment {
  readonly varName: `--${string}`
  readonly from: string
  readonly to: string
  readonly pair: string
}

export interface RemediateThemeResult {
  readonly vars: Record<string, string>
  readonly adjustments: readonly RemediationAdjustment[]
  readonly report: ContrastCheckResult
}

export interface RemediateThemeOptions {
  readonly level?: Wcag22Level | undefined
  readonly prefix?: string | undefined
  readonly pairs?: readonly SemanticPairSpec[] | undefined
}

function requiredRatioFor(usage: ContrastUsage, level: Wcag22Level): number {
  if (usage === 'non-text') return WCAG22_AA_NON_TEXT_RATIO
  if (level === 'AAA') {
    return usage === 'large' ? WCAG22_AAA_LARGE_TEXT_RATIO : WCAG22_AAA_NORMAL_TEXT_RATIO
  }
  return usage === 'large' ? WCAG22_AA_LARGE_TEXT_RATIO : WCAG22_AA_NORMAL_TEXT_RATIO
}

function formatCandidate(l: number, c: number, h: number): string {
  const mapped = mapOklchToGamut({ l, c, h }, 'srgb')
  return oklchToHex(mapped.l, mapped.c, mapped.h)
}

function meetsTargets(
  fg: string,
  bg: string,
  minRatio: number,
  minLc: number,
  base?: string,
): boolean {
  const ratio = contrastWCAG22Ratio(fg, bg, { base })
  if (ratio < minRatio) return false
  const lc = Math.abs(contrastAPCA(fg, bg, { base }))
  return lc >= minLc
}

function searchLightness(
  startL: number,
  targetL: number,
  c: number,
  h: number,
  bg: string,
  minRatio: number,
  minLc: number,
  base?: string,
): string | null {
  const edge = formatCandidate(targetL, c, h)
  if (!meetsTargets(edge, bg, minRatio, minLc, base)) return null

  let failL = startL
  let passL = targetL
  for (let i = 0; i < 28; i++) {
    const mid = (failL + passL) / 2
    const candidate = formatCandidate(mid, c, h)
    if (meetsTargets(candidate, bg, minRatio, minLc, base)) {
      passL = mid
    } else {
      failL = mid
    }
  }
  return formatCandidate(passL, c, h)
}

/**
 * Solves optimal accessible foreground ink (`onPrimary` / `onSurface`) over any background color,
 * preserving optional subtle brand tint while satisfying both WCAG 2.2 (AA/AAA) and APCA |Lc|.
 */
export function solveOnColor(bg: string, opts: SolveOnColorOptions = {}): string {
  const level = opts.level ?? 'AA'
  const minRatio = requiredRatioFor('text', level)
  const minLc = opts.minLc ?? (level === 'AAA' ? 75 : LC_THRESHOLDS.text)
  const tint = opts.tint ?? true

  const bgOklch = colorToOklch(bg)
  const hue = bgOklch.h ?? 0
  const lightChroma = tint && bgOklch.c > 0.005 ? Math.min(0.015, bgOklch.c * 0.15) : 0
  const darkChroma = tint && bgOklch.c > 0.005 ? Math.min(0.025, bgOklch.c * 0.25) : 0

  const lightCandidate = formatCandidate(0.985, lightChroma, hue)
  const darkCandidate = formatCandidate(0.145, darkChroma, hue)

  const lightRatio = contrastWCAG22Ratio(lightCandidate, bg)
  const darkRatio = contrastWCAG22Ratio(darkCandidate, bg)
  const lightOk = meetsTargets(lightCandidate, bg, minRatio, minLc)
  const darkOk = meetsTargets(darkCandidate, bg, minRatio, minLc)

  if (lightOk && !darkOk) return lightCandidate
  if (darkOk && !lightOk) return darkCandidate
  if (lightOk && darkOk) {
    return lightRatio >= darkRatio ? lightCandidate : darkCandidate
  }

  // Fallback to pure white / black if tinted extreme fails
  const whiteOk = meetsTargets('#ffffff', bg, minRatio, minLc)
  const blackOk = meetsTargets('#000000', bg, minRatio, minLc)
  if (whiteOk && !blackOk) return '#ffffff'
  if (blackOk && !whiteOk) return '#000000'
  return contrastWCAG22Ratio('#ffffff', bg) >= contrastWCAG22Ratio('#000000', bg)
    ? '#ffffff'
    : '#000000'
}

/**
 * Adjusts foreground color lightness `L` in OKLCH via binary search (preserving hue `H` and
 * gamut-mapping at every step) with minimal ΔL until WCAG 2.2 and APCA contrast targets pass.
 */
export function ensureContrast(fg: string, bg: string, opts: EnsureContrastOptions = {}): string {
  const level = opts.level ?? 'AA'
  const usage = opts.usage ?? 'text'
  const minRatio = requiredRatioFor(usage, level)
  const minLc = opts.minLc ?? LC_THRESHOLDS[usage]

  if (meetsTargets(fg, bg, minRatio, minLc, opts.base)) {
    return formatCandidate(colorToOklch(fg).l, colorToOklch(fg).c, colorToOklch(fg).h ?? 0)
  }

  const fgOklch = colorToOklch(fg)
  const hue = fgOklch.h ?? 0
  const darker = searchLightness(fgOklch.l, 0, fgOklch.c, hue, bg, minRatio, minLc, opts.base)
  const lighter = searchLightness(fgOklch.l, 1, fgOklch.c, hue, bg, minRatio, minLc, opts.base)

  if (darker !== null && lighter !== null) {
    const dlDark = Math.abs(colorToOklch(darker).l - fgOklch.l)
    const dlLight = Math.abs(colorToOklch(lighter).l - fgOklch.l)
    return dlDark <= dlLight ? darker : lighter
  }
  if (darker !== null) return darker
  if (lighter !== null) return lighter

  // Retry with reduced chroma toward achromatic white/black when high chroma limits achievable lightness
  const darkerAchrom = searchLightness(fgOklch.l, 0, 0, 0, bg, minRatio, minLc, opts.base)
  const lighterAchrom = searchLightness(fgOklch.l, 1, 0, 0, bg, minRatio, minLc, opts.base)
  if (darkerAchrom !== null && lighterAchrom !== null) {
    const dlDark = Math.abs(colorToOklch(darkerAchrom).l - fgOklch.l)
    const dlLight = Math.abs(colorToOklch(lighterAchrom).l - fgOklch.l)
    return dlDark <= dlLight ? darkerAchrom : lighterAchrom
  }
  if (darkerAchrom !== null) return darkerAchrom
  if (lighterAchrom !== null) return lighterAchrom

  throw new ColorsError(
    'CONTRAST_UNREACHABLE',
    `Could not achieve contrast ratio ${minRatio}:1 and |Lc| >= ${minLc} against ${JSON.stringify(bg)}`,
  )
}

function applyVarPrefix(varName: `--${string}`, prefix: string | undefined): `--${string}` {
  const norm = prefix?.trim().replace(/^-+|-+$/g, '') ?? ''
  if (!norm) return varName
  return `--${norm}-${varName.slice(2)}`
}

/**
 * Automatically remediates failing semantic contrast pairs in a resolved variable lookup
 * (e.g. a multi-tenant brand patch) by adjusting foreground roles to pass WCAG 2.2 + APCA.
 */
export function remediateThemeLookup(
  lookup: Readonly<Record<string, string>>,
  opts: RemediateThemeOptions = {},
): RemediateThemeResult {
  const level = opts.level ?? 'AA'
  const specs = opts.pairs ?? SEMANTIC_CONTRAST_PAIRS
  const vars: Record<string, string> = { ...lookup }
  const adjustments: RemediationAdjustment[] = []
  const bgPageKey = applyVarPrefix('--color-bg-page', opts.prefix)
  const baseBg = Object.hasOwn(vars, bgPageKey) ? vars[bgPageKey] : undefined

  const initial = checkThemeContrast(vars, { prefix: opts.prefix, pairs: specs, level })
  const onPrimaryVar = applyVarPrefix('--color-on-primary', opts.prefix)

  // Remediate `--color-on-primary` first if primary button pairs fail
  const primaryFailed = initial.wcagReports.some(
    (r) =>
      (r.pair.label === 'onPrimary/action.primary' || r.pair.label === 'onPrimary/action.primaryHover') &&
      r.result.status === 'fail',
  )
  const primaryKey = applyVarPrefix('--color-action-primary', opts.prefix)
  const primaryHoverKey = applyVarPrefix('--color-action-primary-hover', opts.prefix)
  if (primaryFailed && Object.hasOwn(vars, onPrimaryVar) && Object.hasOwn(vars, primaryKey)) {
    const prev = vars[onPrimaryVar]!
    const primaryBg = vars[primaryKey]!
    const hoverBg = vars[primaryHoverKey]
    const minRatio = requiredRatioFor('text', level)
    const minLc = LC_THRESHOLDS.text
    let solved = solveOnColor(primaryBg, { level })
    if (hoverBg && !meetsTargets(solved, hoverBg, minRatio, minLc)) {
      const hoverSolved = solveOnColor(hoverBg, { level })
      const bothSolved = (c: string): boolean =>
        meetsTargets(c, primaryBg, minRatio, minLc) && meetsTargets(c, hoverBg, minRatio, minLc)
      if (bothSolved(hoverSolved)) {
        solved = hoverSolved
      } else {
        const score = (c: string): number =>
          Math.min(contrastWCAG22Ratio(c, primaryBg), contrastWCAG22Ratio(c, hoverBg))
        solved = score('#ffffff') >= score('#000000') ? '#ffffff' : '#000000'
      }
    }
    if (solved !== prev) {
      vars[onPrimaryVar] = solved
      adjustments.push({ varName: onPrimaryVar, from: prev, to: solved, pair: 'onPrimary/action.primary' })
    }
  }

  for (const spec of specs) {
    const fgKey = applyVarPrefix(spec.fg, opts.prefix)
    const bgKey = applyVarPrefix(spec.bg, opts.prefix)
    const fg = vars[fgKey]
    const bg = vars[bgKey]
    if (fg === undefined || bg === undefined) continue
    const minRatio = requiredRatioFor(spec.usage, level)
    const minLc = LC_THRESHOLDS[spec.usage]
    try {
      if (!meetsTargets(fg, bg, minRatio, minLc, baseBg)) {
        const nextFg = ensureContrast(fg, bg, { level, usage: spec.usage, minLc, base: baseBg })
        if (nextFg !== fg) {
          vars[fgKey] = nextFg
          adjustments.push({ varName: fgKey, from: fg, to: nextFg, pair: spec.label })
        }
      }
    } catch {
      // Non-solid / unparseable tokens stay untouched so checkThemeContrast reports them fail-closed
    }
  }

  const report = checkThemeContrast(vars, { prefix: opts.prefix, pairs: specs, level })
  return { vars, adjustments, report }
}
