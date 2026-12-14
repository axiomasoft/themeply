import { contrastAPCA } from './contrast'
import { ColorsError, type ColorsErrorCode } from './errors'
import {
  isCssColorInGamut,
  mapOklchToGamut,
  oklchToHex,
  parseSeedToOklch,
} from './internal/colorjs-spaces'

export interface ScaleOptions {
  /** Target appearance polarity. Defaults to `'light'`. */
  readonly appearance?: 'light' | 'dark'
  /** Target gamut for serialized OKLCH CSS values. Defaults to `'srgb'`. */
  readonly gamut?: 'srgb' | 'p3'
  /**
   * Behavior when `L(seed)` falls outside `[SEED_L_MIN, SEED_L_MAX]`:
   * - `'error'` (default): throws `ColorsError('SEED_OUT_OF_BAND')` (fail-closed);
   * - `'clamp'`: clamps `L` into band (preserving `C`/`H`) and notifies via `onSeedAdjusted`;
   * - `'preserve'`: preserves exact brand seed across full spectrum `L ∈ [0.05, 0.98]`.
   */
  readonly seedPolicy?: 'error' | 'clamp' | 'preserve'
  /** Invoked when `seedPolicy: 'clamp'` adjusts the seed lightness. */
  readonly onSeedAdjusted?: (info: { readonly from: number; readonly to: number }) => void
}

export interface ScaleStep {
  /** 1..12 (Radix step semantics). */
  readonly index: number
  readonly l: number
  readonly c: number
  readonly h: number
  /** Deterministic OKLCH serialization, e.g. `'oklch(0.9931 0.0031 155.20)'`. */
  readonly css: string
  /** 6-digit sRGB hex fallback (always mapped into sRGB even when `gamut: 'p3'`). */
  readonly hex: string
}

/** Exactly 12 ordered steps. */
export type Scale = readonly ScaleStep[]

/** English semantic descriptions for steps 1..12 (Radix semantics). */
export const STEP_ROLES: readonly string[] = [
  'App background',
  'Subtle background',
  'UI element background',
  'Hovered UI element background',
  'Active or selected UI element background',
  'Subtle borders and separators',
  'UI element border and focus rings',
  'Hovered UI element border',
  'Solid background (seed)',
  'Hovered solid background',
  'Low-contrast text',
  'High-contrast text',
]

const RAMP: Readonly<
  Record<'light' | 'dark', { readonly bg: readonly number[]; readonly l11: number; readonly l12: number; readonly d10: number }>
> = {
  light: { bg: [0.993, 0.982, 0.957, 0.932, 0.9, 0.86, 0.809, 0.741], l11: 0.525, l12: 0.31, d10: -0.03 },
  dark: { bg: [0.187, 0.212, 0.26, 0.295, 0.335, 0.386, 0.45, 0.532], l11: 0.781, l12: 0.914, d10: 0.041 },
}

/** ΔL(oklch) between step 9 (solid) and step 10 (hovered solid). */
export const STEP10_DELTA: Readonly<Record<'light' | 'dark', number>> = {
  light: RAMP.light.d10,
  dark: RAMP.dark.d10,
}

const MU: Readonly<Record<'light' | 'dark', number>> = { light: 0.6, dark: 0.66 }

const CHROMA_SIGMA = 0.18
const STEP1_CHROMA_CAP = 0.01
const STEP2_CHROMA_CAP = 0.02

/** Supported seed lightness band `[SEED_L_MIN, SEED_L_MAX]` for step 9 solid surfaces. */
export const SEED_L_MIN = 0.5
export const SEED_L_MAX = 0.93
export const SEED_L_PRESERVE_MIN = 0.05
export const SEED_L_PRESERVE_MAX = 0.98

const LC11_FLOOR = 60
const LC12_FLOOR = 90

const DL_MIN = 0.02
const DL_11_12 = 0.08

const FLOOR_SEARCH_ITERATIONS = 40
const STEP11_SEPARATION_ATTEMPTS = 6

interface RawStep {
  readonly l: number
  readonly c: number
  readonly h: number
}

function gaussianWeight(l: number, mu: number): number {
  return Math.exp(-((l - mu) ** 2) / (2 * CHROMA_SIGMA ** 2))
}

function formatOklchCss(l: number, c: number, h: number): string {
  if (c === 0) return `oklch(${l.toFixed(4)} 0 0)`
  return `oklch(${l.toFixed(4)} ${c.toFixed(4)} ${h.toFixed(2)})`
}

const CSS_ROUND_GRAIN = 1e-4
const GAMUT_NOISE_EPSILON = 1e-6
const MAX_ROUND_GAMUT_RETREATS = 50

function formatOklchCssInGamut(
  l: number,
  c: number,
  h: number,
  dest: 'srgb' | 'p3',
): { readonly css: string; readonly c: number } {
  let chroma = c
  let css = formatOklchCss(l, chroma, h)
  for (let i = 0; i < MAX_ROUND_GAMUT_RETREATS && chroma > 0 && !isCssColorInGamut(css, dest, GAMUT_NOISE_EPSILON); i++) {
    chroma = Math.max(0, chroma - CSS_ROUND_GRAIN)
    css = formatOklchCss(l, chroma, h)
  }
  return { css, c: chroma }
}

function mapToGamutOklch(raw: RawStep, dest: 'srgb' | 'p3'): RawStep {
  return mapOklchToGamut(raw, dest)
}

function buildStep(index: number, raw: RawStep, isAchromatic: boolean, destGamut: 'srgb' | 'p3'): ScaleStep {
  if (isAchromatic) {
    const l = Math.min(1, Math.max(0, raw.l))
    const hex = oklchToHex(l, 0, 0)
    return { index, l, c: 0, h: 0, css: formatOklchCss(l, 0, 0), hex }
  }

  const mappedForCss = mapToGamutOklch(raw, destGamut)
  const mappedForHex = destGamut === 'srgb' ? mappedForCss : mapToGamutOklch(raw, 'srgb')
  const hex = oklchToHex(mappedForHex.l, mappedForHex.c, mappedForHex.h)
  const { css, c } = formatOklchCssInGamut(mappedForCss.l, mappedForCss.c, mappedForCss.h, destGamut)

  return {
    index,
    l: mappedForCss.l,
    c,
    h: mappedForCss.h,
    css,
    hex,
  }
}

function lcAt(l: number, c: number, h: number, bg: string, dest: 'srgb' | 'p3'): number {
  const mapped = mapToGamutOklch({ l, c, h }, dest)
  return Math.abs(contrastAPCA(formatOklchCss(mapped.l, mapped.c, mapped.h), bg))
}

function enforceFloor(
  l0: number,
  floor: number,
  c: number,
  h: number,
  bg: string,
  lo: number,
  hi: number,
  dest: 'srgb' | 'p3',
  code: ColorsErrorCode,
): number {
  if (lcAt(l0, c, h, bg, dest) + 1e-9 >= floor) return l0

  const edge = lcAt(lo, c, h, bg, dest) > lcAt(hi, c, h, bg, dest) ? lo : hi
  const edgeLc = lcAt(edge, c, h, bg, dest)
  if (edgeLc < floor) {
    throw new ColorsError(
      code,
      `Could not reach |Lc| floor ${floor}: maximum achievable contrast is ${edgeLc.toFixed(1)} at C=${c.toFixed(4)}`,
    )
  }

  let low = l0
  let high = edge
  for (let i = 0; i < FLOOR_SEARCH_ITERATIONS; i++) {
    const mid = (low + high) / 2
    if (lcAt(mid, c, h, bg, dest) >= floor) {
      high = mid
    } else {
      low = mid
    }
  }
  return high
}

/**
 * Generates a 12-step OKLCH color scale shaped after Radix Colors from any opaque CSS Color 4 seed.
 *
 * @throws {ColorsError} code `BAD_SEED` on unparseable or non-opaque seed colors.
 * @throws {ColorsError} code `SEED_OUT_OF_BAND` when `L(seed)` is outside `[SEED_L_MIN, SEED_L_MAX]` and `seedPolicy === 'error'`.
 * @throws {ColorsError} code `CONTRAST_UNREACHABLE` when step 11/12 separation or contrast floors cannot be satisfied.
 */
export function generateScale(seed: string, opts: ScaleOptions = {}): Scale {
  const appearance = opts.appearance ?? 'light'
  const destGamut: 'srgb' | 'p3' = opts.gamut === 'p3' ? 'p3' : 'srgb'
  const seedPolicy = opts.seedPolicy ?? 'error'

  const seedOklch = parseSeedToOklch(seed)
  let l9 = seedOklch.l
  const c9Raw = seedOklch.c
  const h = seedOklch.h
  const isAchromatic = c9Raw === 0

  if (seedPolicy === 'preserve') {
    if (l9 < SEED_L_PRESERVE_MIN || l9 > SEED_L_PRESERVE_MAX) {
      throw new ColorsError(
        'SEED_OUT_OF_BAND',
        `Seed lightness L=${l9.toFixed(4)} is outside preserve band [${SEED_L_PRESERVE_MIN}, ${SEED_L_PRESERVE_MAX}]`,
      )
    }
  } else if (l9 < SEED_L_MIN || l9 > SEED_L_MAX) {
    if (seedPolicy === 'error') {
      throw new ColorsError(
        'SEED_OUT_OF_BAND',
        `Seed lightness L=${l9.toFixed(4)} is outside supported solid band [${SEED_L_MIN}, ${SEED_L_MAX}]; ` +
          `provide a seed within the band or pass opts.seedPolicy: 'clamp'.`,
      )
    }
    const clamped = Math.min(SEED_L_MAX, Math.max(SEED_L_MIN, l9))
    opts.onSeedAdjusted?.({ from: l9, to: clamped })
    l9 = clamped
  }

  const mu = MU[appearance]
  const ramp = RAMP[appearance]
  const g9 = gaussianWeight(l9, mu)

  const step9 = buildStep(9, { l: l9, c: c9Raw, h }, isAchromatic, destGamut)
  const c9 = step9.c

  const built: ScaleStep[] = []
  for (let i = 1; i <= 8; i++) {
    const l = ramp.bg[i - 1]!
    let c = c9 * Math.min(1.0, gaussianWeight(l, mu) / g9)
    if (i === 1) c = Math.min(c, STEP1_CHROMA_CAP)
    if (i === 2) c = Math.min(c, STEP2_CHROMA_CAP)
    built.push(buildStep(i, { l, c, h }, isAchromatic, destGamut))
  }
  built.push(step9)

  const effectiveD10 =
    seedPolicy === 'preserve' && l9 < 0.2
      ? Math.abs(ramp.d10)
      : seedPolicy === 'preserve' && l9 > 0.88
        ? -Math.abs(ramp.d10)
        : ramp.d10
  const l10 = Math.min(1, Math.max(0, l9 + effectiveD10))
  const c10 = c9 * Math.min(1.0, gaussianWeight(l10, mu) / g9)
  built.push(buildStep(10, { l: l10, c: c10, h }, isAchromatic, destGamut))

  const step2 = built[1]!
  const l10Mapped = built[9]!.l
  const [lo, hi] = appearance === 'light' ? [0, step2.l] : [step2.l, 1]

  const c11 = Math.min(c9 * 0.9, 0.13)
  const c12 = Math.min(c9 * (appearance === 'light' ? 0.45 : 0.3), 0.08)

  let step11!: ScaleStep
  for (let k = 1; k <= STEP11_SEPARATION_ATTEMPTS; k++) {
    const gap = DL_MIN * k
    let l11 = ramp.l11
    if (appearance === 'light') {
      if (l11 > l10Mapped - gap) l11 = l10Mapped - gap
    } else if (Math.abs(l11 - l10Mapped) < gap) {
      l11 = l10Mapped + gap
    }
    const l11Floored = enforceFloor(l11, LC11_FLOOR, c11, h, step2.css, lo, hi, destGamut, 'CONTRAST_UNREACHABLE')
    step11 = buildStep(11, { l: l11Floored, c: c11, h }, isAchromatic, destGamut)
    if (Math.abs(step11.l - l10Mapped) >= DL_MIN - 1e-9) break
  }

  if (Math.abs(step11.l - l10Mapped) < DL_MIN - 1e-9) {
    throw new ColorsError(
      'CONTRAST_UNREACHABLE',
      `Step 11 did not separate cleanly from step 10 (ΔL < ${DL_MIN}) after ${STEP11_SEPARATION_ATTEMPTS} attempts: ` +
        `L10=${l10Mapped.toFixed(4)}, L11=${step11.l.toFixed(4)}`,
    )
  }
  built.push(step11)

  const dir = appearance === 'light' ? -1 : 1
  let l12 = ramp.l12
  if (dir * (l12 - step11.l) < DL_11_12) l12 = step11.l + dir * DL_11_12
  l12 = Math.min(1, Math.max(0, l12))
  const l12Floored = enforceFloor(l12, LC12_FLOOR, c12, h, step2.css, lo, hi, destGamut, 'CONTRAST_UNREACHABLE')
  const step12 = buildStep(12, { l: l12Floored, c: c12, h }, isAchromatic, destGamut)
  if (Math.abs(step12.l - step11.l) < DL_MIN - 1e-9) {
    throw new ColorsError(
      'CONTRAST_UNREACHABLE',
      `Step 12 did not separate cleanly from step 11 (ΔL < ${DL_MIN}): L11=${step11.l.toFixed(4)}, L12=${step12.l.toFixed(4)}`,
    )
  }
  built.push(step12)

  return built
}

/** Generates both light and dark 12-step scales from a single seed color. */
export function generateScalePair(
  seed: string,
  opts: Omit<ScaleOptions, 'appearance'> = {},
): { readonly light: Scale; readonly dark: Scale } {
  return {
    light: generateScale(seed, { ...opts, appearance: 'light' }),
    dark: generateScale(seed, { ...opts, appearance: 'dark' }),
  }
}

/** Converts a 12-step scale into a `{ '1': css, ..., '12': css }` dictionary for `defineTokens`. */
export function scaleToTokens(scale: Scale): Record<string, string> {
  const tokens: Record<string, string> = {}
  for (const step of scale) {
    tokens[String(step.index)] = step.css
  }
  return tokens
}
