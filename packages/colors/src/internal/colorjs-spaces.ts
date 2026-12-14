import {
  A98RGB,
  ColorSpace,
  HSL,
  HWB,
  inGamut,
  Lab,
  LCH,
  OKLab,
  OKLCH,
  P3,
  parse,
  ProPhoto,
  REC_2020,
  serialize,
  sRGB,
  sRGB_Linear,
  to,
  toGamut,
  XYZ_D50,
  XYZ_D65,
} from 'colorjs.io/fn'

import { ColorsError } from '../errors'

let registered = false

/**
 * Lazily registers all CSS Color 4 color spaces in `colorjs.io/fn`.
 * Keeps module import pure (`sideEffects: false`) and idempotent across callers.
 */
export function ensureColorSpaces(): void {
  if (registered) return
  ColorSpace.register(sRGB)
  ColorSpace.register(sRGB_Linear)
  ColorSpace.register(P3)
  ColorSpace.register(OKLCH)
  ColorSpace.register(OKLab)
  ColorSpace.register(HSL)
  ColorSpace.register(HWB)
  ColorSpace.register(Lab)
  ColorSpace.register(LCH)
  ColorSpace.register(A98RGB)
  ColorSpace.register(ProPhoto)
  ColorSpace.register(REC_2020)
  ColorSpace.register(XYZ_D65)
  ColorSpace.register(XYZ_D50)
  registered = true
}

const GRADIENT_RE = /^(?:repeating-)?(?:linear|radial|conic)-gradient\(/i
const NON_SOLID_RE = /^(?:var|env|url|image-set|cross-fade|element|calc|color-mix)\(/i

/** Returns true for CSS gradient image values that have no single solid color. */
export function isGradientValue(value: string): boolean {
  return GRADIENT_RE.test(value.trim())
}

/** Returns true for CSS functional/dynamic values that cannot be statically resolved as solid colors. */
export function isNonSolidCssValue(value: string): boolean {
  return NON_SOLID_RE.test(value.trim())
}

function clampUnit(n: number): number {
  if (!Number.isFinite(n)) return 0
  if (n <= 0) return 0
  if (n >= 1) return 1
  return n
}

export interface GamutMappedSrgb {
  readonly coords: [number, number, number]
  readonly alpha: number
}

/**
 * Parses a CSS Color 4 color string, maps wide-gamut colors cleanly into displayable sRGB
 * before channel clamping, and validates that all resulting channels are finite.
 *
 * @throws {ColorsError} code `BAD_COLOR` when the color cannot be parsed.
 */
export function toGamutMappedSrgb(raw: string): GamutMappedSrgb {
  ensureColorSpaces()
  try {
    const parsed = parse(raw)
    const mapped = inGamut(parsed, 'srgb') ? parsed : toGamut(parsed, { space: 'srgb' })
    const srgbColor = to(mapped, 'srgb')
    const [rRaw, gRaw, bRaw] = srgbColor.coords
    const alphaRaw = srgbColor.alpha ?? 1
    if (
      typeof rRaw !== 'number' ||
      typeof gRaw !== 'number' ||
      typeof bRaw !== 'number' ||
      !Number.isFinite(rRaw) ||
      !Number.isFinite(gRaw) ||
      !Number.isFinite(bRaw) ||
      !Number.isFinite(alphaRaw)
    ) {
      throw new ColorsError('BAD_COLOR', `Parsed color produced non-finite sRGB channels: ${JSON.stringify(raw)}`)
    }
    return {
      coords: [clampUnit(rRaw), clampUnit(gRaw), clampUnit(bRaw)],
      alpha: clampUnit(alphaRaw),
    }
  } catch (error) {
    if (error instanceof ColorsError) throw error
    throw new ColorsError('BAD_COLOR', `Could not parse CSS color: ${JSON.stringify(raw)}`, { cause: error })
  }
}

/**
 * Parses any CSS Color 4 color string to OKLCH coordinates `{ l, c, h, alpha }` for seed input.
 * Rejects unparseable values and non-opaque (`alpha < 1`) seeds with `BAD_SEED`.
 */
export function parseSeedToOklch(raw: string): {
  readonly l: number
  readonly c: number
  readonly h: number
} {
  ensureColorSpaces()
  try {
    const parsed = parse(raw)
    const alpha = parsed.alpha ?? 1
    if (!Number.isFinite(alpha) || alpha < 1) {
      throw new ColorsError(
        'BAD_SEED',
        `Scale seed color must be opaque (alpha = 1), received alpha=${String(alpha)} for ${JSON.stringify(raw)}`,
      )
    }
    const asOklch = to(parsed, 'oklch')
    const [lRaw, cRaw, hRaw] = asOklch.coords
    if (typeof lRaw !== 'number' || !Number.isFinite(lRaw) || typeof cRaw !== 'number' || !Number.isFinite(cRaw)) {
      throw new ColorsError('BAD_SEED', `Could not convert seed color to OKLCH: ${JSON.stringify(raw)}`)
    }
    return {
      l: lRaw,
      c: Math.max(0, cRaw),
      h: typeof hRaw === 'number' && Number.isFinite(hRaw) ? hRaw : 0,
    }
  } catch (error) {
    if (error instanceof ColorsError) throw error
    throw new ColorsError('BAD_SEED', `Could not parse seed color for scale generation: ${JSON.stringify(raw)}`, {
      cause: error,
    })
  }
}

/** Porter-Duff "src over opaque backdrop": `coords * alpha + backdrop * (1 - alpha)`. */
export function compositeOver(
  coords: readonly [number, number, number],
  alpha: number,
  backdrop: readonly [number, number, number],
): [number, number, number] {
  if (alpha >= 1) return [coords[0], coords[1], coords[2]]
  if (alpha <= 0) return [backdrop[0], backdrop[1], backdrop[2]]
  return [
    clampUnit(coords[0] * alpha + backdrop[0] * (1 - alpha)),
    clampUnit(coords[1] * alpha + backdrop[1] * (1 - alpha)),
    clampUnit(coords[2] * alpha + backdrop[2] * (1 - alpha)),
  ]
}

/** Opaque sRGB color object shaped for `colorjs.io/fn` `contrastAPCA`. */
export interface OpaqueSrgbColor {
  readonly space: 'srgb'
  readonly coords: [number, number, number]
  readonly alpha: 1
}

/**
 * Resolves foreground and background colors into gamut-mapped opaque sRGB coordinates
 * after Porter-Duff alpha compositing against `base` (when `bg` has alpha < 1).
 *
 * @throws {ColorsError} `GRADIENT_UNSUPPORTED`, `ALPHA_NEEDS_BASE`, or `BAD_COLOR`.
 */
export function flattenAlphaToSrgb(
  fg: string,
  bg: string,
  base: string | undefined,
): { readonly fgOpaque: OpaqueSrgbColor; readonly bgOpaque: OpaqueSrgbColor } {
  if (isGradientValue(fg) || isGradientValue(bg)) {
    throw new ColorsError('GRADIENT_UNSUPPORTED', 'Contrast calculation requires solid colors, not CSS gradients')
  }

  const bgSrgb = toGamutMappedSrgb(bg)
  let bgCoords = bgSrgb.coords

  if (bgSrgb.alpha < 1) {
    if (base === undefined) {
      throw new ColorsError(
        'ALPHA_NEEDS_BASE',
        `Semi-transparent background requires opts.base for contrast calculation (${JSON.stringify(bg)})`,
      )
    }
    const baseSrgb = toGamutMappedSrgb(base)
    if (baseSrgb.alpha < 1) {
      throw new ColorsError('ALPHA_NEEDS_BASE', `Backdrop opts.base must be opaque: ${JSON.stringify(base)}`)
    }
    bgCoords = compositeOver(bgCoords, bgSrgb.alpha, baseSrgb.coords)
  }

  const fgSrgb = toGamutMappedSrgb(fg)
  const fgCoords = compositeOver(fgSrgb.coords, fgSrgb.alpha, bgCoords)

  return {
    fgOpaque: { space: 'srgb', coords: fgCoords, alpha: 1 },
    bgOpaque: { space: 'srgb', coords: bgCoords, alpha: 1 },
  }
}

export interface OklchCoords {
  readonly l: number
  readonly c: number
  readonly h: number | null
  readonly alpha: number
}

/** Parses any CSS Color 4 string to OKLCH coordinates `{ l, c, h, alpha }` via `colorjs.io/fn`. */
export function colorToOklch(raw: string): OklchCoords {
  ensureColorSpaces()
  const parsed = parse(raw)
  const asOklch = to(parsed, 'oklch')
  const [lRaw, cRaw, hRaw] = asOklch.coords
  const alphaRaw = asOklch.alpha ?? 1
  return {
    l: typeof lRaw === 'number' && Number.isFinite(lRaw) ? lRaw : 0,
    c: typeof cRaw === 'number' && Number.isFinite(cRaw) ? Math.max(0, cRaw) : 0,
    h: typeof hRaw === 'number' && Number.isFinite(hRaw) ? hRaw : null,
    alpha: Number.isFinite(alphaRaw) ? clampUnit(alphaRaw) : 1,
  }
}

/** Converts OKLCH coordinates (gamut-mapped to sRGB) into `#rrggbb` or `#rrggbbaa`. */
export function oklchToHex(l: number, c: number, h: number | null, alpha = 1): string {
  ensureColorSpaces()
  const hue = h === null || !Number.isFinite(h) ? 0 : h
  const mapped = toGamut(
    { space: OKLCH, coords: [clampUnit(l), Math.max(0, c), hue], alpha: clampUnit(alpha) },
    { space: 'srgb' },
  )
  const srgbColor = to(mapped, 'srgb')
  return serialize(srgbColor, { format: 'hex', collapse: false })
}

/** Strictly parses any CSS Color 4 color string and returns hex (`#rrggbb` or `#rrggbbaa`), throwing on invalid/non-literal inputs. */
export function colorToHexStrict(raw: string): string {
  ensureColorSpaces()
  const parsed = parse(raw)
  const mapped = inGamut(parsed, 'srgb') ? parsed : toGamut(parsed, { space: 'srgb' })
  const srgbColor = to(mapped, 'srgb')
  return serialize(srgbColor, { format: 'hex', collapse: false })
}

/** Fail-safe hex conversion returning unparseable inputs unchanged. */
export function colorToHex(raw: string): string {
  try {
    return colorToHexStrict(raw)
  } catch {
    return raw
  }
}

/** Maps OKLCH coordinates into `'srgb'` or `'p3'` gamut and returns resulting OKLCH `{ l, c, h }`. */
export function mapOklchToGamut(
  raw: { readonly l: number; readonly c: number; readonly h: number },
  dest: 'srgb' | 'p3',
): { readonly l: number; readonly c: number; readonly h: number } {
  ensureColorSpaces()
  const color = { space: OKLCH, coords: [raw.l, Math.max(0, raw.c), raw.h] as [number, number, number], alpha: 1 }
  const mapped = inGamut(color, dest) ? color : toGamut(color, { space: dest })
  const back = to(mapped, 'oklch')
  const [lRaw, cRaw, hRaw] = back.coords
  return {
    l: typeof lRaw === 'number' && Number.isFinite(lRaw) ? lRaw : 0,
    c: typeof cRaw === 'number' && Number.isFinite(cRaw) ? Math.max(0, cRaw) : 0,
    h: typeof hRaw === 'number' && Number.isFinite(hRaw) ? hRaw : 0,
  }
}

/** Checks whether a CSS color string lies within `'srgb'` or `'p3'` gamut within epsilon `1e-6`. */
export function isCssColorInGamut(css: string, dest: 'srgb' | 'p3', epsilon = 1e-6): boolean {
  ensureColorSpaces()
  try {
    const parsed = parse(css)
    const converted = to(parsed, dest)
    const [r, g, b] = converted.coords
    if (typeof r !== 'number' || typeof g !== 'number' || typeof b !== 'number') return false
    return (
      r >= -epsilon && r <= 1 + epsilon &&
      g >= -epsilon && g <= 1 + epsilon &&
      b >= -epsilon && b <= 1 + epsilon
    )
  } catch {
    return false
  }
}

/** Converts any CSS Color 4 string to OKLab `[L, a, b]`. */
export function colorToOklab(raw: string): [number, number, number] {
  ensureColorSpaces()
  const parsed = parse(raw)
  const lab = to(parsed, 'oklab')
  return [lab.coords[0] ?? 0, lab.coords[1] ?? 0, lab.coords[2] ?? 0]
}
