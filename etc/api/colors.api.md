# @themeply/colors

> Packed `.d.ts` snapshot for public export map entries. Update with `pnpm api-report:update`.

## Export `.`

<!-- types: ./dist/index.d.ts -->

### File `dist/index.d.ts`

```dts
//#region src/errors.d.ts
/** Коды ошибок @themeply/colors (P2.1; SEED_OUT_OF_BAND/CONTRAST_UNREACHABLE — P8.5; ALPHA_NEEDS_BASE — P8.6). */
type ColorsErrorCode = 'BAD_COLOR' | 'BAD_SEED' | 'SEED_OUT_OF_BAND' | 'CONTRAST_UNREACHABLE' | 'ALPHA_NEEDS_BASE' | 'GRADIENT_UNSUPPORTED';
/** Ошибка @themeply/colors. Гейт fail-closed: непарсибельный вход всегда бросает, не пропускает. */
declare class ColorsError extends Error {
  readonly code: ColorsErrorCode;
  constructor(code: ColorsErrorCode, message: string, options?: ErrorOptions);
}
//#endregion
//#region src/wcag22.d.ts
/** WCAG 2.2 success criterion 1.4.3 — normal text at level AA. */
declare const WCAG22_AA_NORMAL_TEXT_RATIO = 4.5;
/** WCAG 2.2 — large text at level AA (1.4.3). */
declare const WCAG22_AA_LARGE_TEXT_RATIO = 3;
/** WCAG 2.2 success criterion 1.4.11 — non-text contrast at level AA. */
declare const WCAG22_AA_NON_TEXT_RATIO = 3;
/** WCAG 2.2 success criterion 1.4.6 — normal text at level AAA. */
declare const WCAG22_AAA_NORMAL_TEXT_RATIO = 7;
/** WCAG 2.2 success criterion 1.4.6 — large text at level AAA. */
declare const WCAG22_AAA_LARGE_TEXT_RATIO = 4.5;
type Wcag22TextSize = 'normal' | 'large';
type Wcag22Level = 'AA' | 'AAA';
type Wcag22IndeterminateReason = 'unparseable' | 'alpha_needs_base' | 'gradient' | 'non_solid';
interface Wcag22TextContext {
  readonly level: Wcag22Level;
  readonly size: Wcag22TextSize;
}
type Wcag22Policy = {
  readonly kind: 'wcag22-text';
  readonly context: Wcag22TextContext;
} | {
  readonly kind: 'wcag22-non-text';
} | {
  readonly kind: 'apca-advisory';
};
interface Wcag22ContrastOk {
  readonly status: 'pass' | 'fail';
  readonly policy: 'wcag22-text' | 'wcag22-non-text';
  readonly ratio: number;
  readonly threshold: number;
  readonly pass: boolean;
}
interface Wcag22ContrastIndeterminate {
  readonly status: 'indeterminate';
  readonly policy: 'wcag22-text' | 'wcag22-non-text';
  readonly reason: Wcag22IndeterminateReason;
  readonly message: string;
}
type Wcag22ContrastResult = Wcag22ContrastOk | Wcag22ContrastIndeterminate;
/** Relative luminance for sRGB (WCAG 2.x definition, clamped to `[0, 1]`). */
declare function relativeLuminanceSrgb(coords: readonly [number, number, number]): number;
declare function wcagContrastRatio(l1: number, l2: number): number;
/**
 * WCAG 2.2 contrast ratio for a foreground/background pair (gamut-mapped opaque sRGB after alpha flattening).
 * @throws {ColorsError} `BAD_COLOR`, `ALPHA_NEEDS_BASE`, or `GRADIENT_UNSUPPORTED`
 */
declare function contrastWCAG22Ratio(fg: string, bg: string, opts?: ContrastOptions): number;
declare function wcag22Threshold(policy: Wcag22Policy): number | null;
declare function evaluateWcag22Policy(fg: string, bg: string, policy: Extract<Wcag22Policy, {
  kind: 'wcag22-text';
} | {
  kind: 'wcag22-non-text';
}>, opts?: ContrastOptions): Wcag22ContrastResult;
//#endregion
//#region src/contrast.d.ts
type ContrastUsage = 'body' | 'text' | 'large' | 'non-text';
/** Minimum |Lc| thresholds by usage role (APCA advisory): body 75, text 60, large/non-text 45. */
declare const LC_THRESHOLDS: Readonly<Record<ContrastUsage, number>>;
interface ContrastOptions {
  /**
   * Opaque backdrop beneath a semi-transparent `bg` (typically `--color-bg-page`).
   * Required when `bg` has alpha < 1 — otherwise throws `ColorsError('ALPHA_NEEDS_BASE')`.
   */
  readonly base?: string | undefined;
}
/**
 * Signed APCA Lc contrast (`fg` over `bg`). Negative values indicate light-on-dark polarity;
 * compare magnitudes via `Math.abs(lc)`.
 *
 * @throws {ColorsError} code `BAD_COLOR` on unparseable colors (fail-closed).
 * @throws {ColorsError} code `ALPHA_NEEDS_BASE` on semi-transparent `bg` without `opts.base`.
 */
declare function contrastAPCA(fg: string, bg: string, opts?: ContrastOptions): number;
interface ContrastPair {
  readonly fg: string;
  readonly bg: string;
  readonly usage: ContrastUsage;
  /** Human-readable label for reporting (e.g. 'text/bg.page'). */
  readonly label?: string | undefined;
  /** Opaque backdrop beneath semi-transparent `bg`, forwarded to contrast evaluators. */
  readonly base?: string | undefined;
  /** Optional WCAG 2.2 conformance level (`'AA'` default or `'AAA'`). */
  readonly level?: Wcag22Level | undefined;
}
interface ContrastReport {
  readonly pair: ContrastPair;
  readonly lc: number;
  readonly required: number;
  readonly pass: boolean;
}
interface WcagContrastReport {
  readonly pair: ContrastPair;
  readonly result: Wcag22ContrastResult;
}
interface ContrastCheckResult {
  /** Normative WCAG 2.2 AA gate (fails closed on failed, indeterminate, or zero checked pairs). */
  readonly pass: boolean;
  /** APCA advisory channel — does not drive `pass`. */
  readonly apcaPass: boolean;
  /** Count of color pairs successfully evaluated against concrete colors. */
  readonly checked: number;
  /** Count of semantic pairs skipped because a token was absent from the lookup. */
  readonly skipped: number;
  /** Count of evaluated pairs whose contrast could not be resolved (gradient, non-solid, unparseable, missing backdrop). */
  readonly indeterminate: number;
  /** Total unevaluated pairs (`skipped + indeterminate`). */
  readonly unchecked: number;
  /** Evaluated coverage fraction in `[0, 1]` (`checked / (checked + unchecked)`, or `0` when empty). */
  readonly coverage: number;
  readonly wcagReports: readonly WcagContrastReport[];
  readonly reports: readonly ContrastReport[];
}
interface CheckThemeContrastOptions {
  /** Optional custom-property prefix (e.g. `'acme'` resolves `--acme-color-text`). */
  readonly prefix?: string | undefined;
  /** Optional semantic pair specification override; defaults to `SEMANTIC_CONTRAST_PAIRS`. */
  readonly pairs?: readonly SemanticPairSpec[] | undefined;
  /** Normative WCAG 2.2 level (`'AA'` default or `'AAA'`). */
  readonly level?: Wcag22Level | undefined;
}
/**
 * Evaluates a batch of foreground/background pairs against normative WCAG 2.2 AA and advisory APCA.
 * Never throws on unparseable, gradient, or non-solid inputs — surfaces them as `status: 'indeterminate'`
 * with `pass: false` (fail-closed) and exact coverage telemetry.
 */
declare function checkContrast(pairs: readonly ContrastPair[]): ContrastCheckResult;
declare const WCAG_THRESHOLDS: Readonly<Record<ContrastUsage, number>>;
/** Semantic contrast pair specification referencing CSS custom property names. */
interface SemanticPairSpec {
  readonly fg: `--${string}`;
  readonly bg: `--${string}`;
  readonly usage: ContrastUsage;
  readonly label: string;
}
/** Canonical semantic contrast pairs verified for Themeply themes. */
declare const SEMANTIC_CONTRAST_PAIRS: readonly SemanticPairSpec[];
/**
 * Evaluates semantic contrast pairs against a flat resolved variable map for a single theme.
 * Supports optional variable prefixing and custom pair tables while reporting skipped/unchecked counts.
 */
declare function checkThemeContrast(lookup: Readonly<Record<string, string>>, opts?: CheckThemeContrastOptions): ContrastCheckResult;
//#endregion
//#region src/scale.d.ts
interface ScaleOptions {
  /** Target appearance polarity. Defaults to `'light'`. */
  readonly appearance?: 'light' | 'dark';
  /** Target gamut for serialized OKLCH CSS values. Defaults to `'srgb'`. */
  readonly gamut?: 'srgb' | 'p3';
  /**
   * Behavior when `L(seed)` falls outside `[SEED_L_MIN, SEED_L_MAX]`:
   * - `'error'` (default): throws `ColorsError('SEED_OUT_OF_BAND')` (fail-closed);
   * - `'clamp'`: clamps `L` into band (preserving `C`/`H`) and notifies via `onSeedAdjusted`;
   * - `'preserve'`: preserves exact brand seed across full spectrum `L ∈ [0.05, 0.98]`.
   */
  readonly seedPolicy?: 'error' | 'clamp' | 'preserve';
  /** Invoked when `seedPolicy: 'clamp'` adjusts the seed lightness. */
  readonly onSeedAdjusted?: (info: {
    readonly from: number;
    readonly to: number;
  }) => void;
}
interface ScaleStep {
  /** 1..12 (Radix step semantics). */
  readonly index: number;
  readonly l: number;
  readonly c: number;
  readonly h: number;
  /** Deterministic OKLCH serialization, e.g. `'oklch(0.9931 0.0031 155.20)'`. */
  readonly css: string;
  /** 6-digit sRGB hex fallback (always mapped into sRGB even when `gamut: 'p3'`). */
  readonly hex: string;
}
/** Exactly 12 ordered steps. */
type Scale = readonly ScaleStep[];
/** English semantic descriptions for steps 1..12 (Radix semantics). */
declare const STEP_ROLES: readonly string[];
/** ΔL(oklch) between step 9 (solid) and step 10 (hovered solid). */
declare const STEP10_DELTA: Readonly<Record<'light' | 'dark', number>>;
/** Supported seed lightness band `[SEED_L_MIN, SEED_L_MAX]` for step 9 solid surfaces. */
declare const SEED_L_MIN = 0.5;
declare const SEED_L_MAX = 0.93;
declare const SEED_L_PRESERVE_MIN = 0.05;
declare const SEED_L_PRESERVE_MAX = 0.98;
/**
 * Generates a 12-step OKLCH color scale shaped after Radix Colors from any opaque CSS Color 4 seed.
 *
 * @throws {ColorsError} code `BAD_SEED` on unparseable or non-opaque seed colors.
 * @throws {ColorsError} code `SEED_OUT_OF_BAND` when `L(seed)` is outside `[SEED_L_MIN, SEED_L_MAX]` and `seedPolicy === 'error'`.
 * @throws {ColorsError} code `CONTRAST_UNREACHABLE` when step 11/12 separation or contrast floors cannot be satisfied.
 */
declare function generateScale(seed: string, opts?: ScaleOptions): Scale;
/** Generates both light and dark 12-step scales from a single seed color. */
declare function generateScalePair(seed: string, opts?: Omit<ScaleOptions, 'appearance'>): {
  readonly light: Scale;
  readonly dark: Scale;
};
/** Converts a 12-step scale into a `{ '1': css, ..., '12': css }` dictionary for `defineTokens`. */
declare function scaleToTokens(scale: Scale): Record<string, string>;
//#endregion
//#region src/internal/colorjs-spaces.d.ts
interface OklchCoords {
  readonly l: number;
  readonly c: number;
  readonly h: number | null;
  readonly alpha: number;
}
/** Parses any CSS Color 4 string to OKLCH coordinates `{ l, c, h, alpha }` via `colorjs.io/fn`. */
declare function colorToOklch(raw: string): OklchCoords;
/** Converts OKLCH coordinates (gamut-mapped to sRGB) into `#rrggbb` or `#rrggbbaa`. */
declare function oklchToHex(l: number, c: number, h: number | null, alpha?: number): string;
/** Strictly parses any CSS Color 4 color string and returns hex (`#rrggbb` or `#rrggbbaa`), throwing on invalid/non-literal inputs. */
declare function colorToHexStrict(raw: string): string;
/** Fail-safe hex conversion returning unparseable inputs unchanged. */
declare function colorToHex(raw: string): string;
/** Converts any CSS Color 4 string to OKLab `[L, a, b]`. */
declare function colorToOklab(raw: string): [number, number, number];
//#endregion
//#region src/remediate.d.ts
interface SolveOnColorOptions {
  readonly level?: Wcag22Level | undefined;
  readonly minLc?: number | undefined;
  /** Blend subtle brand chroma into the selected light/dark ink. Default `true`. */
  readonly tint?: boolean | undefined;
}
interface EnsureContrastOptions {
  readonly level?: Wcag22Level | undefined;
  readonly usage?: ContrastUsage | undefined;
  readonly minLc?: number | undefined;
  readonly base?: string | undefined;
}
interface RemediationAdjustment {
  readonly varName: `--${string}`;
  readonly from: string;
  readonly to: string;
  readonly pair: string;
}
interface RemediateThemeResult {
  readonly vars: Record<string, string>;
  readonly adjustments: readonly RemediationAdjustment[];
  readonly report: ContrastCheckResult;
}
interface RemediateThemeOptions {
  readonly level?: Wcag22Level | undefined;
  readonly prefix?: string | undefined;
  readonly pairs?: readonly SemanticPairSpec[] | undefined;
}
/**
 * Solves optimal accessible foreground ink (`onPrimary` / `onSurface`) over any background color,
 * preserving optional subtle brand tint while satisfying both WCAG 2.2 (AA/AAA) and APCA |Lc|.
 */
declare function solveOnColor(bg: string, opts?: SolveOnColorOptions): string;
/**
 * Adjusts foreground color lightness `L` in OKLCH via binary search (preserving hue `H` and
 * gamut-mapping at every step) with minimal ΔL until WCAG 2.2 and APCA contrast targets pass.
 */
declare function ensureContrast(fg: string, bg: string, opts?: EnsureContrastOptions): string;
/**
 * Automatically remediates failing semantic contrast pairs in a resolved variable lookup
 * (e.g. a multi-tenant brand patch) by adjusting foreground roles to pass WCAG 2.2 + APCA.
 */
declare function remediateThemeLookup(lookup: Readonly<Record<string, string>>, opts?: RemediateThemeOptions): RemediateThemeResult;
//#endregion
//#region src/palette.d.ts
interface GenerateThemePaletteOptions {
  readonly brand: string;
  readonly appearance?: 'light' | 'dark' | undefined;
  readonly gamut?: 'srgb' | 'p3' | undefined;
  /** Chroma tint inherited by the neutral scale from the brand hue (`0` = pure gray, `0.015` default). */
  readonly neutralTint?: number | undefined;
  /** Contrast target (`'standard'` = AA, `'high'` = AAA). Default `'standard'`. */
  readonly contrastLevel?: 'standard' | 'high' | undefined;
}
interface GeneratedThemePalette {
  readonly appearance: 'light' | 'dark';
  readonly scales: {
    readonly brand: Scale;
    readonly neutral: Scale;
    readonly success: Scale;
    readonly warning: Scale;
    readonly error: Scale;
    readonly info: Scale;
  };
  readonly roles: Readonly<Record<string, string>>;
}
/**
 * Generates a full accessible theme palette (brand, tinted neutral, success, warning, error, info)
 * and semantic CSS custom-property roles from a single brand seed color (any L ∈ [0.05, 0.98]).
 */
declare function generateThemePalette(opts: GenerateThemePaletteOptions): GeneratedThemePalette;
//#endregion
//#region src/cvd.d.ts
type CvdType = 'protanopia' | 'deuteranopia' | 'tritanopia';
interface CvdPairReport {
  readonly a: string;
  readonly b: string;
  readonly type: CvdType;
  readonly deltaE: number;
  readonly pass: boolean;
}
interface CvdDistinguishabilityResult {
  readonly pass: boolean;
  readonly minDeltaE: number;
  readonly pairs: readonly CvdPairReport[];
}
/**
 * Simulates how a CSS Color 4 color is perceived under Protanopia, Deuteranopia, or Tritanopia
 * at `severity ∈ [0, 1]` (default `1.0`), operating in linear sRGB.
 */
declare function simulateCvd(color: string, type: CvdType, severity?: number): string;
/** Computes perceptual Euclidean distance ΔE_OK between two CSS colors in OKLab. */
declare function deltaEOk(colorA: string, colorB: string): number;
/**
 * Checks pairwise perceptual distinguishability (ΔE_OK >= minDeltaE) of a set of status/chart
 * colors across Protanopia, Deuteranopia, and Tritanopia.
 */
declare function checkCvdDistinguishability(colors: Readonly<Record<string, string>>, opts?: {
  readonly minDeltaE?: number | undefined;
  readonly severity?: number | undefined;
}): CvdDistinguishabilityResult;
//#endregion
//#region src/atelier.d.ts
declare const axioma_protected_invariants: Readonly<{
  light: Readonly<{
    'ax.color.accounting.red_storno': "#D40C1A";
    'ax.color.accounting.red_storno.fg': "#D40C1A" | "#FF9892";
    'ax.color.status.danger': "#FF9892" | "#C62828";
    'ax.color.accounting.debit': "#68D5BC" | "#006755";
    'ax.color.accounting.credit': "#98BCFF" | "#204F9F";
    'ax.color.tax.urgent': "#FFBD73" | "#944000";
  }>;
  dark: Readonly<{
    'ax.color.accounting.red_storno': "#D40C1A";
    'ax.color.accounting.red_storno.fg': "#D40C1A" | "#FF9892";
    'ax.color.status.danger': "#FF9892" | "#C62828";
    'ax.color.accounting.debit': "#68D5BC" | "#006755";
    'ax.color.accounting.credit': "#98BCFF" | "#204F9F";
    'ax.color.tax.urgent': "#FFBD73" | "#944000";
  }>;
}>;
/** Map from the original color independently for each display, never via the sRGB fallback. */
declare function atelierGamutPair(css: string): {
  srgb: string;
  p3: number[];
};
/** Restore trusted semantic colors last, including on offline tenant patches. */
declare function enforceAtelierBrand(mode: keyof typeof axioma_protected_invariants, colors: Readonly<Record<string, string>>): Record<string, string>;
//#endregion
export { type CheckThemeContrastOptions, ColorsError, type ColorsErrorCode, type ContrastCheckResult, type ContrastOptions, type ContrastPair, type ContrastReport, type ContrastUsage, type CvdDistinguishabilityResult, type CvdPairReport, type CvdType, type EnsureContrastOptions, type GenerateThemePaletteOptions, type GeneratedThemePalette, LC_THRESHOLDS, type OklchCoords, type RemediateThemeOptions, type RemediateThemeResult, type RemediationAdjustment, SEED_L_MAX, SEED_L_MIN, SEED_L_PRESERVE_MAX, SEED_L_PRESERVE_MIN, SEMANTIC_CONTRAST_PAIRS, STEP10_DELTA, STEP_ROLES, type Scale, type ScaleOptions, type ScaleStep, type SemanticPairSpec, type SolveOnColorOptions, WCAG22_AAA_LARGE_TEXT_RATIO, WCAG22_AAA_NORMAL_TEXT_RATIO, WCAG22_AA_LARGE_TEXT_RATIO, WCAG22_AA_NON_TEXT_RATIO, WCAG22_AA_NORMAL_TEXT_RATIO, WCAG_THRESHOLDS, type Wcag22ContrastResult, type Wcag22IndeterminateReason, type Wcag22Level, type Wcag22Policy, type Wcag22TextContext, type Wcag22TextSize, type WcagContrastReport, atelierGamutPair, axioma_protected_invariants, checkContrast, checkCvdDistinguishability, checkThemeContrast, colorToHex, colorToHexStrict, colorToOklab, colorToOklch, contrastAPCA, contrastWCAG22Ratio, deltaEOk, enforceAtelierBrand, ensureContrast, evaluateWcag22Policy, generateScale, generateScalePair, generateThemePalette, oklchToHex, relativeLuminanceSrgb, remediateThemeLookup, scaleToTokens, simulateCvd, solveOnColor, wcag22Threshold, wcagContrastRatio };
```
