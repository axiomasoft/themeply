import Color from 'colorjs.io'
import { STEP10_DELTA } from '@themeply/colors'

function clampUnit(n: number): number {
  return Math.min(1, Math.max(0, n))
}

function readAlpha(color: Color): number {
  return typeof color.alpha === 'number' && Number.isFinite(color.alpha) ? clampUnit(color.alpha) : 1
}

/**
 * Parses any CSS Color 4 color string and returns full hex (`#rrggbb` or `#rrggbbaa` when `alpha < 1`).
 * Unparseable inputs pass through unchanged.
 */
export function toHex(value: string): string {
  try {
    return new Color(value).toString({ format: 'hex', collapse: false })
  } catch {
    return value
  }
}

/**
 * Strict version of `toHex` throwing when a value cannot be resolved as a literal color
 * (e.g. `var()`, `color-mix()`, `light-dark()`, `currentColor`, `calc()`).
 */
export function toHexStrict(value: string): string {
  return new Color(value).toString({ format: 'hex', collapse: false })
}

function shiftL(hex: string, delta: number): string {
  const c = new Color(hex).to('oklch')
  c.coords[0] = clampUnit((c.coords[0] as number) + delta)
  return c.toGamut({ space: 'srgb' }).toString({ format: 'hex', collapse: false })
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
  const base = new Color(baseHex).to('oklch')
  const hover = new Color(hoverHex).to('oklch')
  const l0 = base.coords[0] as number
  const c0 = base.coords[1] as number
  const h0 = base.coords[2] as number | null | undefined
  const l1 = hover.coords[0] as number
  const c1 = hover.coords[1] as number
  const h1 = hover.coords[2] as number | null | undefined

  const l = clampUnit(l0 + k * (l1 - l0))
  const c = Math.max(0, c0 + k * (c1 - c0))
  const h = c <= ACHROMATIC_CHROMA_EPS ? 0 : extrapolateHue(h0, c0, h1, c1, k)
  const alpha = clampUnit(readAlpha(base) + k * (readAlpha(hover) - readAlpha(base)))

  return new Color('oklch', [l, c, h], alpha).toGamut({ space: 'srgb' }).toString({ format: 'hex', collapse: false })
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
