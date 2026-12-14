/**
 * Complete Theme Palette Synthesizer (`generateThemePalette`): builds harmonious 12-step
 * brand, tinted-neutral, and semantic status scales + contrast-verified role mappings.
 */

import { checkThemeContrast } from './contrast'
import { colorToOklch, oklchToHex } from './internal/colorjs-spaces'
import { ensureContrast, remediateThemeLookup, solveOnColor } from './remediate'
import { generateScale, type Scale } from './scale'
import { WCAG22_AAA_NORMAL_TEXT_RATIO, contrastWCAG22Ratio, type Wcag22Level } from './wcag22'

export interface GenerateThemePaletteOptions {
  readonly brand: string
  readonly appearance?: 'light' | 'dark' | undefined
  readonly gamut?: 'srgb' | 'p3' | undefined
  /** Chroma tint inherited by the neutral scale from the brand hue (`0` = pure gray, `0.015` default). */
  readonly neutralTint?: number | undefined
  /** Contrast target (`'standard'` = AA, `'high'` = AAA). Default `'standard'`. */
  readonly contrastLevel?: 'standard' | 'high' | undefined
}

export interface GeneratedThemePalette {
  readonly appearance: 'light' | 'dark'
  readonly scales: {
    readonly brand: Scale
    readonly neutral: Scale
    readonly success: Scale
    readonly warning: Scale
    readonly error: Scale
    readonly info: Scale
  }
  readonly roles: Readonly<Record<string, string>>
}

function makeTintedNeutralSeed(brandHue: number, tint: number): string {
  const chroma = Math.max(0, Math.min(0.05, tint))
  if (chroma === 0) return 'oklch(0.55 0 0)'
  return `oklch(0.55 ${chroma.toFixed(4)} ${brandHue.toFixed(2)})`
}

function harmonizeHue(baseHue: number, brandHue: number, pull = 0.08): number {
  const diff = ((((brandHue - baseHue) % 360) + 540) % 360) - 180
  return (((baseHue + diff * pull) % 360) + 360) % 360
}

/**
 * Generates a full accessible theme palette (brand, tinted neutral, success, warning, error, info)
 * and semantic CSS custom-property roles from a single brand seed color (any L ∈ [0.05, 0.98]).
 */
export function generateThemePalette(opts: GenerateThemePaletteOptions): GeneratedThemePalette {
  const appearance = opts.appearance ?? 'light'
  const gamut = opts.gamut ?? 'srgb'
  const neutralTint = opts.neutralTint ?? 0.012
  const contrastLevel = opts.contrastLevel ?? 'standard'
  const wcagLevel: Wcag22Level = contrastLevel === 'high' ? 'AAA' : 'AA'

  const brandOklch = colorToOklch(opts.brand)
  const brandHue = brandOklch.h ?? 250

  const brand = generateScale(opts.brand, { appearance, gamut, seedPolicy: 'preserve' })
  const neutral = generateScale(makeTintedNeutralSeed(brandHue, neutralTint), {
    appearance,
    gamut,
    seedPolicy: 'clamp',
  })

  const successSeed = `oklch(0.60 0.16 ${harmonizeHue(148, brandHue).toFixed(2)})`
  const warningSeed = `oklch(0.75 0.16 ${harmonizeHue(75, brandHue).toFixed(2)})`
  const errorSeed = `oklch(0.58 0.20 ${harmonizeHue(25, brandHue).toFixed(2)})`
  const infoSeed = `oklch(0.60 0.15 ${harmonizeHue(245, brandHue).toFixed(2)})`

  const success = generateScale(successSeed, { appearance, gamut })
  const warning = generateScale(warningSeed, { appearance, gamut })
  const error = generateScale(errorSeed, { appearance, gamut })
  const info = generateScale(infoSeed, { appearance, gamut })

  const stepVal = (s: Scale, idx: number): string => s[idx - 1]!.css
  const bgPage = stepVal(neutral, 1)
  const bgSubtle = stepVal(neutral, 2)
  const bgElevated = appearance === 'light' ? '#ffffff' : stepVal(neutral, 2)
  let primary = stepVal(brand, 9)
  let primaryHover = stepVal(brand, 10)
  if (contrastLevel === 'high') {
    const canAaa =
      Math.max(contrastWCAG22Ratio('#ffffff', primary), contrastWCAG22Ratio('#000000', primary)) >=
      WCAG22_AAA_NORMAL_TEXT_RATIO
    if (!canAaa) {
      const targetInk = appearance === 'dark' ? '#000000' : '#ffffff'
      primary = ensureContrast(primary, targetInk, { level: 'AAA', usage: 'text' })
    }
  }
  const onPrimary = solveOnColor(primary, { level: wcagLevel })
  if (
    !checkThemeContrast(
      { '--color-action-primary': primaryHover, '--color-on-primary': onPrimary },
      {
        pairs: [{ fg: '--color-on-primary', bg: '--color-action-primary', usage: 'text', label: 'hover' }],
        level: wcagLevel,
      },
    ).pass
  ) {
    primaryHover = ensureContrast(primaryHover, onPrimary, { level: wcagLevel, usage: 'text' })
  }

  const text = contrastLevel === 'high'
    ? (appearance === 'light' ? oklchToHex(0.15, 0, 0) : oklchToHex(0.98, 0, 0))
    : stepVal(neutral, 12)
  const textMuted = contrastLevel === 'high' ? stepVal(neutral, 12) : stepVal(neutral, 11)
  const link = contrastLevel === 'high' ? stepVal(brand, 12) : stepVal(brand, 11)
  const linkHover = stepVal(brand, 12)
  const focusRing =
    contrastLevel === 'high'
      ? (appearance === 'light' ? oklchToHex(0.25, 0.12, brandHue) : oklchToHex(0.88, 0.12, brandHue))
      : stepVal(brand, 8)

  const roles: Record<string, string> = remediateThemeLookup(
    {
      '--color-bg-page': bgPage,
      '--color-bg-subtle': bgSubtle,
      '--color-bg-elevated': bgElevated,
      '--color-text': text,
      '--color-text-muted': textMuted,
      '--color-border': stepVal(neutral, 6),
      '--color-border-strong': stepVal(neutral, 8),
      '--color-action-primary': primary,
      '--color-action-primary-hover': primaryHover,
      '--color-on-primary': onPrimary,
      '--color-link': link,
      '--color-link-hover': linkHover,
      '--color-focus-ring': focusRing,
      '--color-success': stepVal(success, 9),
      '--color-warning': stepVal(warning, 9),
      '--color-error': stepVal(error, 9),
      '--color-info': stepVal(info, 9),
    },
    { level: wcagLevel },
  ).vars

  return {
    appearance,
    scales: { brand, neutral, success, warning, error, info },
    roles: Object.freeze(roles),
  }
}
