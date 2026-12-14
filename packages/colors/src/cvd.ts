/**
 * Color Vision Deficiency (CVD) simulation using Machado, Oliveira & Fernandes (2009)
 * 3x3 physiological matrices applied strictly in linear sRGB, plus pairwise ΔE_OK checks.
 */

import { colorToOklab, oklchToHex, toGamutMappedSrgb } from './internal/colorjs-spaces'

export type CvdType = 'protanopia' | 'deuteranopia' | 'tritanopia'

export interface CvdPairReport {
  readonly a: string
  readonly b: string
  readonly type: CvdType
  readonly deltaE: number
  readonly pass: boolean
}

export interface CvdDistinguishabilityResult {
  readonly pass: boolean
  readonly minDeltaE: number
  readonly pairs: readonly CvdPairReport[]
}

// Machado et al. (2009, IEEE TVCG) Table 1 — severity 1.0 matrices for linear sRGB
const CVD_MATRICES: Readonly<Record<CvdType, readonly [readonly [number, number, number], readonly [number, number, number], readonly [number, number, number]]>> = {
  protanopia: [
    [0.152286, 1.052583, -0.204868],
    [0.114503, 0.786281, 0.099216],
    [-0.003882, -0.048116, 1.051998],
  ],
  deuteranopia: [
    [0.367322, 0.860646, -0.227968],
    [0.280085, 0.672501, 0.047413],
    [-0.01182, 0.04294, 0.968881],
  ],
  tritanopia: [
    [1.255528, -0.076749, -0.178779],
    [-0.078411, 0.930809, 0.147602],
    [0.004733, 0.691367, 0.3039],
  ],
}

function srgbToLinear(c: number): number {
  return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4
}

function linearToSrgb(c: number): number {
  const clamped = Math.min(1, Math.max(0, c))
  return clamped <= 0.0031308 ? clamped * 12.92 : 1.055 * clamped ** (1 / 2.4) - 0.055
}

function clampUnit(n: number): number {
  return Math.min(1, Math.max(0, n))
}

function rgbToHex(r: number, g: number, b: number, alpha: number): string {
  const byte = (v: number): string =>
    Math.round(clampUnit(v) * 255)
      .toString(16)
      .padStart(2, '0')
  const base = `#${byte(r)}${byte(g)}${byte(b)}`
  return alpha < 1 ? `${base}${byte(alpha)}` : base
}

/**
 * Simulates how a CSS Color 4 color is perceived under Protanopia, Deuteranopia, or Tritanopia
 * at `severity ∈ [0, 1]` (default `1.0`), operating in linear sRGB.
 */
export function simulateCvd(color: string, type: CvdType, severity = 1): string {
  const s = clampUnit(severity)
  const srgb = toGamutMappedSrgb(color)
  if (s === 0) {
    return rgbToHex(srgb.coords[0], srgb.coords[1], srgb.coords[2], srgb.alpha)
  }

  const lr = srgbToLinear(srgb.coords[0])
  const lg = srgbToLinear(srgb.coords[1])
  const lb = srgbToLinear(srgb.coords[2])

  const m = CVD_MATRICES[type]
  const sr = m[0][0] * lr + m[0][1] * lg + m[0][2] * lb
  const sg = m[1][0] * lr + m[1][1] * lg + m[1][2] * lb
  const sb = m[2][0] * lr + m[2][1] * lg + m[2][2] * lb

  const outR = linearToSrgb(lr + s * (sr - lr))
  const outG = linearToSrgb(lg + s * (sg - lg))
  const outB = linearToSrgb(lb + s * (sb - lb))

  // Preserve oklchToHex formatting consistency when opaque vs alpha
  if (srgb.alpha < 1) return rgbToHex(outR, outG, outB, srgb.alpha)
  return rgbToHex(outR, outG, outB, 1)
}

/** Computes perceptual Euclidean distance ΔE_OK between two CSS colors in OKLab. */
export function deltaEOk(colorA: string, colorB: string): number {
  const [l1, a1, b1] = colorToOklab(colorA)
  const [l2, a2, b2] = colorToOklab(colorB)
  return Math.hypot(l1 - l2, a1 - a2, b1 - b2)
}

/**
 * Checks pairwise perceptual distinguishability (ΔE_OK >= minDeltaE) of a set of status/chart
 * colors across Protanopia, Deuteranopia, and Tritanopia.
 */
export function checkCvdDistinguishability(
  colors: Readonly<Record<string, string>>,
  opts: { readonly minDeltaE?: number | undefined; readonly severity?: number | undefined } = {},
): CvdDistinguishabilityResult {
  const minDeltaE = opts.minDeltaE ?? 0.08
  const severity = opts.severity ?? 1
  const keys = Object.keys(colors)
  const types: readonly CvdType[] = ['protanopia', 'deuteranopia', 'tritanopia']
  const pairs: CvdPairReport[] = []

  for (const type of types) {
    for (let i = 0; i < keys.length; i++) {
      for (let j = i + 1; j < keys.length; j++) {
        const ka = keys[i]!
        const kb = keys[j]!
        const simA = simulateCvd(colors[ka]!, type, severity)
        const simB = simulateCvd(colors[kb]!, type, severity)
        const deltaE = deltaEOk(simA, simB)
        pairs.push({ a: ka, b: kb, type, deltaE, pass: deltaE >= minDeltaE })
      }
    }
  }

  return {
    pass: pairs.every((p) => p.pass),
    minDeltaE,
    pairs,
  }
}

export { oklchToHex }
