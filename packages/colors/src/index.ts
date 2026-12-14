export { ColorsError } from './errors'
export type { ColorsErrorCode } from './errors'

export {
  LC_THRESHOLDS,
  WCAG_THRESHOLDS,
  contrastAPCA,
  checkContrast,
  SEMANTIC_CONTRAST_PAIRS,
  checkThemeContrast,
} from './contrast'
export type {
  ContrastUsage,
  ContrastOptions,
  ContrastPair,
  ContrastReport,
  WcagContrastReport,
  ContrastCheckResult,
  CheckThemeContrastOptions,
  SemanticPairSpec,
} from './contrast'

export {
  WCAG22_AA_LARGE_TEXT_RATIO,
  WCAG22_AA_NON_TEXT_RATIO,
  WCAG22_AA_NORMAL_TEXT_RATIO,
  WCAG22_AAA_LARGE_TEXT_RATIO,
  WCAG22_AAA_NORMAL_TEXT_RATIO,
  contrastWCAG22Ratio,
  evaluateWcag22Policy,
  relativeLuminanceSrgb,
  wcag22Threshold,
  wcagContrastRatio,
} from './wcag22'
export type {
  Wcag22ContrastResult,
  Wcag22IndeterminateReason,
  Wcag22Level,
  Wcag22Policy,
  Wcag22TextContext,
  Wcag22TextSize,
} from './wcag22'

export {
  SEED_L_MIN,
  SEED_L_MAX,
  SEED_L_PRESERVE_MIN,
  SEED_L_PRESERVE_MAX,
  STEP_ROLES,
  STEP10_DELTA,
  generateScale,
  generateScalePair,
  scaleToTokens,
} from './scale'
export type { Scale, ScaleOptions, ScaleStep } from './scale'

export {
  colorToHex,
  colorToHexStrict,
  colorToOklab,
  colorToOklch,
  oklchToHex,
} from './internal/colorjs-spaces'
export type { OklchCoords } from './internal/colorjs-spaces'

export { ensureContrast, remediateThemeLookup, solveOnColor } from './remediate'
export type {
  EnsureContrastOptions,
  RemediateThemeOptions,
  RemediateThemeResult,
  RemediationAdjustment,
  SolveOnColorOptions,
} from './remediate'

export { generateThemePalette } from './palette'
export type { GenerateThemePaletteOptions, GeneratedThemePalette } from './palette'

export { checkCvdDistinguishability, deltaEOk, simulateCvd } from './cvd'
export type { CvdDistinguishabilityResult, CvdPairReport, CvdType } from './cvd'

export { atelierGamutPair, axioma_protected_invariants, enforceAtelierBrand } from './atelier'
