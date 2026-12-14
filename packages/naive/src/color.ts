import {
  STEP10_DELTA,
  colorToHex,
  colorToHexStrict,
  colorToOklch,
  oklchToHex,
} from '@themeply/colors'

function clampUnit(n: number): number {
  return Math.min(1, Math.max(0, n))
}

/**
 * Parses any CSS Color 4 color string and returns full hex (`#rrggbb` or `#rrggbbaa` when `alpha < 1`).
 * Unparseable inputs pass through unchanged.
 */
export function toHex(value: string): string {
  return colorToHex(value)
}

/**
 * Strict version of `toHex` throwing when a value cannot be resolved as a literal color
 * (e.g. `var()`, `color-mix()`, `light-dark()`, `currentColor`, `calc()`).
 */
export function toHexStrict(value: string): string {
  return colorToHexStrict(value)
}

function shiftL(hex: string, delta: number): string {
  const c = colorToOklch(hex)
  return oklchToHex(clampUnit(c.l + delta), c.c, c.h, c.alpha)
}

const ACHROMATIC_CHROMA_EPS = 1e-6

function isAchromaticCoord(c: number, h: number | null | undefined): boolean {
  return c <= ACHROMATIC_CHROMA_EPS || h === null || h === undefined || !Number.isFinite(h)
}

function extrapolateHue(
  h0: number | null | undefined,
  c0: number,
  h1: number | null | undefined,
  c1: number,
  k: number,
): number {
  const achro0 = isAchromaticCoord(c0, h0)
  const achro1 = isAchromaticCoord(c1, h1)
  if (achro0 && achro1) return 0
  if (achro0) return h1 as number
  if (achro1) return h0 as number
  const shortestDelta = (((((h1 as number) - (h0 as number)) % 360) + 540) % 360) - 180
  return ((((h0 as number) + k * shortestDelta) % 360) + 360) % 360
}

/**
 * Extrapolates `base -> hover` in OKLCH by factor `k`, preserving alpha and avoiding
 * hue jumps across achromatic colors.
 */
function extrapolateOklch(baseHex: string, hoverHex: string, k: number): string {
  const base = colorToOklch(baseHex)
  const hover = colorToOklch(hoverHex)

  const l = clampUnit(base.l + k * (hover.l - base.l))
  const c = Math.max(0, base.c + k * (hover.c - base.c))
  const h = c <= ACHROMATIC_CHROMA_EPS ? 0 : extrapolateHue(base.h, base.c, hover.h, hover.c, k)
  const alpha = clampUnit(base.alpha + k * (hover.alpha - base.alpha))

  return oklchToHex(l, c, h, alpha)
}

export interface DeriveInput {
  /** Base solid fill (hex). */
  base: string
  /** Light/dark appearance scale direction. */
  appearance: 'light' | 'dark'
  /** Explicit hover override if defined in the theme. */
  hover?: string | undefined
  /** Explicit pressed override if defined in the theme. */
  pressed?: string | undefined
  /** Explicit suppl override if defined in the theme. */
  suppl?: string | undefined
}

/**
 * Derives missing `*Hover`, `*Pressed`, and `*Suppl` colors consistent with Themeply's OKLCH scale.
 */
export function deriveInteractionStates(i: DeriveInput): { hover: string; pressed: string; suppl: string } {
  const delta = STEP10_DELTA[i.appearance]
  const hover = i.hover ?? shiftL(i.base, delta)
  const pressed = i.pressed ?? (i.hover !== undefined ? extrapolateOklch(i.base, i.hover, 2) : shiftL(i.base, 2 * delta))
  const suppl = i.suppl ?? i.base
  return { hover, pressed, suppl }
}
