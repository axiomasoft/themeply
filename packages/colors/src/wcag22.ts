import type { ContrastOptions } from './contrast'
import { ColorsError } from './errors'
import { flattenAlphaToSrgb, isGradientValue, isNonSolidCssValue } from './internal/colorjs-spaces'

/** WCAG 2.2 success criterion 1.4.3 — normal text at level AA. */
export const WCAG22_AA_NORMAL_TEXT_RATIO = 4.5

/** WCAG 2.2 — large text at level AA (1.4.3). */
export const WCAG22_AA_LARGE_TEXT_RATIO = 3

/** WCAG 2.2 success criterion 1.4.11 — non-text contrast at level AA. */
export const WCAG22_AA_NON_TEXT_RATIO = 3

/** WCAG 2.2 success criterion 1.4.6 — normal text at level AAA. */
export const WCAG22_AAA_NORMAL_TEXT_RATIO = 7

/** WCAG 2.2 success criterion 1.4.6 — large text at level AAA. */
export const WCAG22_AAA_LARGE_TEXT_RATIO = 4.5

export type Wcag22TextSize = 'normal' | 'large'
export type Wcag22Level = 'AA' | 'AAA'

export type Wcag22IndeterminateReason =
  | 'unparseable'
  | 'alpha_needs_base'
  | 'gradient'
  | 'non_solid'

export interface Wcag22TextContext {
  readonly level: Wcag22Level
  readonly size: Wcag22TextSize
}

export type Wcag22Policy =
  | { readonly kind: 'wcag22-text'; readonly context: Wcag22TextContext }
  | { readonly kind: 'wcag22-non-text' }
  | { readonly kind: 'apca-advisory' }

export interface Wcag22ContrastOk {
  readonly status: 'pass' | 'fail'
  readonly policy: 'wcag22-text' | 'wcag22-non-text'
  readonly ratio: number
  readonly threshold: number
  readonly pass: boolean
}

export interface Wcag22ContrastIndeterminate {
  readonly status: 'indeterminate'
  readonly policy: 'wcag22-text' | 'wcag22-non-text'
  readonly reason: Wcag22IndeterminateReason
  readonly message: string
}

export type Wcag22ContrastResult = Wcag22ContrastOk | Wcag22ContrastIndeterminate

function channelLinear(c: number): number {
  const clamped = !Number.isFinite(c) ? 0 : Math.min(1, Math.max(0, c))
  return clamped <= 0.04045 ? clamped / 12.92 : ((clamped + 0.055) / 1.055) ** 2.4
}

/** Relative luminance for sRGB (WCAG 2.x definition, clamped to `[0, 1]`). */
export function relativeLuminanceSrgb(coords: readonly [number, number, number]): number {
  const r = channelLinear(coords[0])
  const g = channelLinear(coords[1])
  const b = channelLinear(coords[2])
  return 0.2126 * r + 0.7152 * g + 0.0722 * b
}

export function wcagContrastRatio(l1: number, l2: number): number {
  const lighter = Math.max(l1, l2)
  const darker = Math.min(l1, l2)
  return (lighter + 0.05) / (darker + 0.05)
}

/**
 * WCAG 2.2 contrast ratio for a foreground/background pair (gamut-mapped opaque sRGB after alpha flattening).
 * @throws {ColorsError} `BAD_COLOR`, `ALPHA_NEEDS_BASE`, or `GRADIENT_UNSUPPORTED`
 */
export function contrastWCAG22Ratio(fg: string, bg: string, opts?: ContrastOptions): number {
  try {
    const { fgOpaque, bgOpaque } = flattenAlphaToSrgb(fg, bg, opts?.base)
    const lFg = relativeLuminanceSrgb(fgOpaque.coords)
    const lBg = relativeLuminanceSrgb(bgOpaque.coords)
    return wcagContrastRatio(lFg, lBg)
  } catch (error) {
    if (error instanceof ColorsError) throw error
    throw new ColorsError(
      'BAD_COLOR',
      `Could not parse color pair for WCAG contrast: fg=${JSON.stringify(fg)}, bg=${JSON.stringify(bg)}`,
      { cause: error },
    )
  }
}

export function wcag22Threshold(policy: Wcag22Policy): number | null {
  switch (policy.kind) {
    case 'wcag22-text':
      if (policy.context.level === 'AAA') {
        return policy.context.size === 'large' ? WCAG22_AAA_LARGE_TEXT_RATIO : WCAG22_AAA_NORMAL_TEXT_RATIO
      }
      return policy.context.size === 'large' ? WCAG22_AA_LARGE_TEXT_RATIO : WCAG22_AA_NORMAL_TEXT_RATIO
    case 'wcag22-non-text':
      return WCAG22_AA_NON_TEXT_RATIO
    case 'apca-advisory':
      return null
  }
}

export function evaluateWcag22Policy(
  fg: string,
  bg: string,
  policy: Extract<Wcag22Policy, { kind: 'wcag22-text' } | { kind: 'wcag22-non-text' }>,
  opts?: ContrastOptions,
): Wcag22ContrastResult {
  const policyName = policy.kind

  if (isGradientValue(fg) || isGradientValue(bg)) {
    return {
      status: 'indeterminate',
      policy: policyName,
      reason: 'gradient',
      message: 'WCAG contrast ratio requires solid colors, not CSS gradients',
    }
  }

  try {
    const ratio = contrastWCAG22Ratio(fg, bg, opts)
    const threshold = wcag22Threshold(policy)!
    const pass = ratio >= threshold
    return { status: pass ? 'pass' : 'fail', policy: policyName, ratio, threshold, pass }
  } catch (error) {
    if (error instanceof ColorsError) {
      if (error.code === 'GRADIENT_UNSUPPORTED') {
        return {
          status: 'indeterminate',
          policy: policyName,
          reason: 'gradient',
          message: error.message,
        }
      }
      if (error.code === 'ALPHA_NEEDS_BASE') {
        return {
          status: 'indeterminate',
          policy: policyName,
          reason: 'alpha_needs_base',
          message: error.message,
        }
      }
      if (error.code === 'BAD_COLOR') {
        const reason: Wcag22IndeterminateReason =
          isNonSolidCssValue(fg) || isNonSolidCssValue(bg) ? 'non_solid' : 'unparseable'
        return {
          status: 'indeterminate',
          policy: policyName,
          reason,
          message: error.message,
        }
      }
    }
    return {
      status: 'indeterminate',
      policy: policyName,
      reason: isNonSolidCssValue(fg) || isNonSolidCssValue(bg) ? 'non_solid' : 'unparseable',
      message: error instanceof Error ? error.message : String(error),
    }
  }
}
