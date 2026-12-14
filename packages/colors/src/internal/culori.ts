// Single lazy culori/fn registration boundary for `@themeply/colors` (sideEffects: false).
import {
  formatHex as culoriFormatHex,
  inGamut as culoriInGamut,
  modeOklch,
  modeP3,
  modeRgb,
  toGamut as culoriToGamut,
  useMode,
} from 'culori/fn'

export interface OklchColor {
  readonly mode: 'oklch'
  readonly l?: number
  readonly c?: number
  readonly h?: number
  readonly alpha?: number
}

interface RgbLikeColor {
  readonly mode: 'rgb' | 'p3'
  readonly r?: number
  readonly g?: number
  readonly b?: number
  readonly alpha?: number
}

type ColorInput = string | OklchColor | RgbLikeColor | undefined

let oklchConverter: ((color: ColorInput) => OklchColor | undefined) | undefined
let rgbConverter: ((color: ColorInput) => RgbLikeColor | undefined) | undefined
let p3Converter: ((color: ColorInput) => RgbLikeColor | undefined) | undefined

function ensureModes(): void {
  if (oklchConverter && rgbConverter && p3Converter) return
  oklchConverter = useMode(modeOklch) as (color: ColorInput) => OklchColor | undefined
  rgbConverter = useMode(modeRgb) as (color: ColorInput) => RgbLikeColor | undefined
  p3Converter = useMode(modeP3) as (color: ColorInput) => RgbLikeColor | undefined
}

/** Converts a CSS color string or culori color object to OKLCH coordinates. */
export function oklch(color: ColorInput): OklchColor | undefined {
  ensureModes()
  return oklchConverter!(color)
}

/** Converts a CSS color string or culori color object to sRGB coordinates. */
export function rgb(color: ColorInput): RgbLikeColor | undefined {
  ensureModes()
  return rgbConverter!(color)
}

/** Converts a CSS color string or culori color object to Display P3 coordinates. */
export function p3(color: ColorInput): RgbLikeColor | undefined {
  ensureModes()
  return p3Converter!(color)
}

/** Formats a culori color input as a 6-digit sRGB hex string. */
export function formatHex(color: ColorInput): string {
  ensureModes()
  return culoriFormatHex(color as never) ?? '#000000'
}

/** Ensures culori modes are registered and returns an `inGamut` predicate for the destination mode. */
export function inGamut(mode: 'rgb' | 'p3'): (color: ColorInput) => boolean {
  ensureModes()
  return culoriInGamut(mode) as (color: ColorInput) => boolean
}

/** Ensures culori modes are registered and returns a CSS Color 4 gamut mapper. */
export function toGamut(dest: 'rgb' | 'p3', source: 'oklch'): (color: ColorInput) => unknown {
  ensureModes()
  return culoriToGamut(dest, source) as (color: ColorInput) => unknown
}
