# @themeply/core

> Packed `.d.ts` snapshot for public export map entries. Update with `pnpm api-report:update`.

## Export `.`

<!-- types: ./dist/index.d.ts -->

### File `dist/index.d.ts`

```dts
import { AutoComplete, CssVarName, CssVarRef, GroupTokenType, InferLeafTokenType, ResolvedTheme, ResolvedToken, SysPatch, SysTreeInput, TextStyleValue, ThemeDefinition, Token, TokenLeafInput, TokenTreeInput, TokenType, Tokenized, TokenizedSys, WellKnownGroupTypes, WellKnownSys, isToken } from "./types.js";
import { ThemeConfig, defineTheme, defineTokens, themeNames } from "./define.js";
import { ExtendThemeExtension, extendTheme } from "./extend.js";
import { DIAGNOSTIC_SCHEMA_VERSION, Diagnostic, DiagnosticFormat, DiagnosticFormatter, DiagnosticProvenance, DiagnosticReport, DiagnosticSeverity, RelatedLocation, SourceLocation } from "./diagnostics/types.js";
import { NAMESPACE_TABLE, NamingOptions, cssVar, formatVarName, kebabSegment } from "./naming.js";
import { AliasRule, AliasesOption, legacyV0Alias } from "./aliases/legacy-v0.js";
import { ResolveOptions, resolveTheme } from "./resolve.js";
import { SerializeCssOptions, serializeThemeCss } from "./serialize.js";
import { ContractContrastPairSpec, ContractTokenRule, StandardSchemaV1, ThemeContract, ThemeContractSpec, createContractValidatorExtension, defineContract, validateThemeContract } from "./contract.js";
import { AxesThemeConfig, AxesThemeDefinition, AxisBinding, CompoundVariant, ResolvedAxesTheme, ResolvedAxisContext, ResolvedCompoundVariant, SerializeAxesCssOptions, ThemeAxisConfig, defineAxesTheme, resolveAxesTheme, serializeAxesCss } from "./axes.js";
import { ElementLike, StyleApplier, applyTheme, clearTheme, createStyleApplier, themeVars } from "./apply.js";
import { ConstructableSheetLike, SheetApplier, SheetApplierOptions, SheetTargetLike, createSheetApplier } from "./sheet-applier.js";
import { DEFAULT_TENANT_TRUST, TENANT_PATCH_POLICIES, TenantPatchPolicy, TenantPatchPolicyOptions, TenantTrustLevel, resolveTenantPatchPolicy } from "./patch-policy.js";
import { ApplyPatchOptions, ApplyPatchResult, ComposeTenantOptions, ComposeTenantResult, SerializePatchOptions, TenantThemePatch, applyTenantThemePatch, applyThemePatch, composeTenantTheme, serializeThemePatch } from "./patch.js";
import { ALLOWED_TENANT_TYPES, TextStyleTenantValue } from "./patch-grammar.js";
import { JsonSchema, JsonSchemaNode, TenantSchemaOptions, tenantThemeSchema } from "./schema.js";
import { DTCGExport, ToDTCGOptions, toDTCG } from "./dtcg/to-dtcg.js";
import { FromDTCGOptions, FromDTCGResult, fromDTCG } from "./dtcg/from-dtcg.js";
import { formatColor, parseColor } from "./dtcg/color.js";
import { THEMEPLY_ERROR_CODES, ThemeplyError, ThemeplyErrorCode, ThemeplyErrorOptions } from "./errors.js";
import { DIAGNOSTIC_CODES } from "./diagnostics/catalog.js";
import { aggregateDiagnostics } from "./diagnostics/aggregate.js";
import { formatDiagnostics } from "./diagnostics/format.js";
import { diagnosticFromDtcg, diagnosticFromGraphIssue, diagnosticFromThemeplyError, diagnosticFromUnknown, diagnosticsFromGraphIssues } from "./diagnostics/from-legacy.js";
export { ALLOWED_TENANT_TYPES, type AliasRule, type AliasesOption, type ApplyPatchOptions, type ApplyPatchResult, type AutoComplete, type AxesThemeConfig, type AxesThemeDefinition, type AxisBinding, type ComposeTenantOptions, type ComposeTenantResult, type CompoundVariant, type ConstructableSheetLike, type ContractContrastPairSpec, type ContractTokenRule, type CssVarName, type CssVarRef, DEFAULT_TENANT_TRUST, DIAGNOSTIC_CODES, DIAGNOSTIC_SCHEMA_VERSION, type DTCGExport, type Diagnostic, type DiagnosticFormat, type DiagnosticFormatter, type DiagnosticProvenance, type DiagnosticReport, type DiagnosticSeverity, type ElementLike, type ExtendThemeExtension, type FromDTCGOptions, type FromDTCGResult, type GroupTokenType, type InferLeafTokenType, type JsonSchema, type JsonSchemaNode, NAMESPACE_TABLE, type NamingOptions, type RelatedLocation, type ResolveOptions, type ResolvedAxesTheme, type ResolvedAxisContext, type ResolvedCompoundVariant, type ResolvedTheme, type ResolvedToken, type SerializeAxesCssOptions, type SerializeCssOptions, type SerializePatchOptions, type SheetApplier, type SheetApplierOptions, type SheetTargetLike, type SourceLocation, type StandardSchemaV1, type StyleApplier, type SysPatch, type SysTreeInput, TENANT_PATCH_POLICIES, THEMEPLY_ERROR_CODES, type TenantPatchPolicy, type TenantPatchPolicyOptions, type TenantSchemaOptions, type TenantThemePatch, type TenantTrustLevel, type TextStyleTenantValue, type TextStyleValue, type ThemeAxisConfig, type ThemeConfig, type ThemeContract, type ThemeContractSpec, type ThemeDefinition, ThemeplyError, type ThemeplyErrorCode, type ThemeplyErrorOptions, type ToDTCGOptions, type Token, type TokenLeafInput, type TokenTreeInput, type TokenType, type Tokenized, type TokenizedSys, type WellKnownGroupTypes, type WellKnownSys, aggregateDiagnostics, applyTenantThemePatch, applyTheme, applyThemePatch, clearTheme, composeTenantTheme, createContractValidatorExtension, createSheetApplier, createStyleApplier, cssVar, defineAxesTheme, defineContract, defineTheme, defineTokens, diagnosticFromDtcg, diagnosticFromGraphIssue, diagnosticFromThemeplyError, diagnosticFromUnknown, diagnosticsFromGraphIssues, extendTheme, formatColor, formatDiagnostics, formatVarName, fromDTCG, isToken, kebabSegment, legacyV0Alias, parseColor, resolveAxesTheme, resolveTenantPatchPolicy, resolveTheme, serializeAxesCss, serializeThemeCss, serializeThemePatch, tenantThemeSchema, themeNames, themeVars, toDTCG, validateThemeContract };
```

### File `dist/aliases/legacy-v0.d.ts`

```dts
import { CssVarName } from "../types.js";

//#region src/aliases/legacy-v0.d.ts
/**
 * Возвращает легаси-имя переменной для канонического пути или null (алиас не нужен).
 *
 * Правила v0 (R-01 §Naming):
 *  - `color.<роль…>` → семантика без префикса 'color-': `['color','bg','page']` → `--bg-page`,
 *    `['color','primary']` → `--primary`;
 *  - `text.<s>` → `--size-<донорский kebab>`: `['text','2xl']` → `--size-2-xl` (донорские стили
 *    ссылаются на `--size-2-xl`; финальная сверка формы — P5 по diff переменных);
 *  - `space.*` / `radius.*` / `z.*` → null: донорское имя (`--spacing-*`/`--radius-*`/`--z-*`)
 *    уже совпадает с каноническим, отдельный алиас не нужен;
 *  - остальные группы → null.
 */
declare function legacyV0Alias(path: readonly string[]): CssVarName | null;
/** Функция-правило легаси-моста: путь → имя переменной или null. */
type AliasRule = (path: readonly string[]) => CssVarName | null;
/** Опция алиасов резолвера (P1.4): встроенный пресет 'legacy-v0' или своя функция-правило. */
type AliasesOption = 'legacy-v0' | AliasRule;
//#endregion
export { AliasRule, AliasesOption, legacyV0Alias };
```

### File `dist/apply.d.ts`

```dts
import { ResolvedTheme } from "./types.js";

//#region src/apply.d.ts
/** Structural minimum of a DOM element the applier writes to. */
interface ElementLike {
  style: {
    setProperty(name: string, value: string): void;
    removeProperty(name: string): string;
  };
}
/** Diffing runtime handle owning only the custom properties written through it. */
interface StyleApplier {
  apply(vars: Readonly<Record<string, string>>): void;
  clear(): void;
  dispose(): void;
}
/**
 * Returns the variable dictionary to apply (`resolved.vars`, or a named theme's overrides +
 * dependent aliases). Returns a fresh copy safe to mutate.
 */
declare function themeVars<TTheme extends string>(resolved: ResolvedTheme<TTheme>, theme?: NoInfer<TTheme>): Record<string, string>;
/** Writes the variables inline on `el` via `setProperty`, in key order. */
declare function applyTheme(el: ElementLike, vars: Readonly<Record<string, string>>): void;
/**
 * Creates a stateful style applier owning ONLY the custom properties written through it:
 * diffs subsequent `apply()` calls to remove stale owned variables without touching unrelated
 * inline styles, and cleans up everything on `clear()` / `dispose()`.
 */
declare function createStyleApplier(target: ElementLike): StyleApplier;
/** Removes custom properties from `el` (`removeProperty`). */
declare function clearTheme(el: ElementLike, names: readonly string[]): void;
declare function clearTheme(el: ElementLike, resolved: ResolvedTheme): void;
//#endregion
export { ElementLike, StyleApplier, applyTheme, clearTheme, createStyleApplier, themeVars };
```

### File `dist/axes.d.ts`

```dts
import { CssVarName, ResolvedTheme, ResolvedToken, SysPatch, SysTreeInput, ThemeDefinition, TokenTreeInput } from "./types.js";
import { ResolveOptions } from "./resolve.js";
import { SerializeCssOptions } from "./serialize.js";

//#region src/axes.d.ts
type AxisBinding = {
  readonly kind: 'attribute';
  readonly attribute: string;
} | {
  readonly kind: 'media';
  readonly queries: Readonly<Record<string, string>>;
} | {
  readonly kind: 'selector';
  readonly selectors: Readonly<Record<string, string>>;
} | {
  readonly kind: 'container';
  readonly name?: string | undefined;
  readonly queries: Readonly<Record<string, string>>;
};
interface ThemeAxisConfig<TSys extends SysTreeInput = SysTreeInput, TContext extends string = string> {
  readonly default: TContext;
  readonly binding?: AxisBinding | undefined;
  readonly schemes?: Partial<Record<TContext, 'light' | 'dark'>> | undefined;
  readonly contexts: Readonly<Record<TContext, SysPatch<TSys> | TokenTreeInput>>;
}
type AxisContextName<TAxis> = TAxis extends {
  readonly contexts: infer C;
} ? keyof C & string : string;
interface CompoundVariant<TSys extends SysTreeInput = SysTreeInput, TAxesMap extends Record<string, ThemeAxisConfig<TSys, string>> = Record<string, ThemeAxisConfig<TSys, string>>> {
  readonly when: Partial<{ readonly [K in keyof TAxesMap]: AxisContextName<TAxesMap[K]> | readonly AxisContextName<TAxesMap[K]>[] }>;
  readonly scheme?: 'light' | 'dark' | undefined;
  readonly patch: SysPatch<TSys> | TokenTreeInput;
}
interface AxesThemeConfig<TSys extends SysTreeInput = SysTreeInput, TAxesMap extends Record<string, ThemeAxisConfig<NoInfer<TSys>, string>> = Record<string, ThemeAxisConfig<NoInfer<TSys>, string>>> {
  readonly base: TSys;
  readonly axes: TAxesMap;
  readonly variants?: readonly CompoundVariant<NoInfer<TSys>, NoInfer<TAxesMap>>[] | undefined;
  readonly baseScheme?: 'light' | 'dark' | undefined;
}
interface AxesThemeDefinition<TSys extends SysTreeInput = SysTreeInput, TAxesMap extends Record<string, ThemeAxisConfig<TSys, string>> = Record<string, ThemeAxisConfig<TSys, string>>> {
  readonly baseDefinition: ThemeDefinition<TSys, string>;
  readonly axisOrder: readonly (keyof TAxesMap & string)[];
  readonly axes: TAxesMap;
  readonly variants: readonly CompoundVariant<TSys, TAxesMap>[];
}
interface ResolvedAxisContext {
  readonly axis: string;
  readonly context: string;
  readonly scheme?: 'light' | 'dark' | undefined;
  readonly tokens: readonly ResolvedToken[];
}
interface ResolvedCompoundVariant {
  readonly when: Readonly<Record<string, readonly string[]>>;
  readonly scheme?: 'light' | 'dark' | undefined;
  readonly tokens: readonly ResolvedToken[];
}
interface ResolvedAxesTheme {
  readonly base: ResolvedTheme<string>;
  readonly axisOrder: readonly string[];
  readonly bindings: Readonly<Record<string, AxisBinding>>;
  readonly defaults: Readonly<Record<string, string>>;
  readonly contexts: readonly ResolvedAxisContext[];
  readonly variants: readonly ResolvedCompoundVariant[];
}
interface SerializeAxesCssOptions extends Omit<SerializeCssOptions, 'themeAttribute'> {
  /** Generate descendant selectors for compound attribute rules (`[a][b], [a] [b], [b] [a]`). */
  readonly nestedScopes?: boolean | undefined;
}
/**
 * Defines a validated multi-axis theme with orthogonal axes (`mode`, `brand`, `density`, etc.)
 * and deterministic compound variants.
 */
declare function defineAxesTheme<const TSys extends SysTreeInput, const TAxesMap extends Record<string, ThemeAxisConfig<NoInfer<TSys>, string>>>(config: AxesThemeConfig<TSys, TAxesMap>): AxesThemeDefinition<TSys, TAxesMap>;
/**
 * Resolves a multi-axis theme definition without Cartesian explosion, validating DAGs across
 * all axes and compound variants.
 */
declare function resolveAxesTheme<TSys extends SysTreeInput = SysTreeInput, TAxesMap extends Record<string, ThemeAxisConfig<TSys, string>> = Record<string, ThemeAxisConfig<TSys, string>>>(def: AxesThemeDefinition<TSys, TAxesMap>, opts?: ResolveOptions): ResolvedAxesTheme;
/**
 * Serializes a {@link ResolvedAxesTheme} into deterministic CSS respecting axis bindings,
 * `@layer` wrapping, media/container queries, and compound variant specificity ordering.
 */
declare function serializeAxesCss(resolved: ResolvedAxesTheme, opts?: SerializeAxesCssOptions): string;
//#endregion
export { AxesThemeConfig, AxesThemeDefinition, AxisBinding, AxisContextName, CompoundVariant, ResolvedAxesTheme, ResolvedAxisContext, ResolvedCompoundVariant, SerializeAxesCssOptions, ThemeAxisConfig, defineAxesTheme, resolveAxesTheme, serializeAxesCss };
```

### File `dist/contract.d.ts`

```dts
import { ResolvedTheme, TokenType } from "./types.js";
import { Diagnostic } from "./diagnostics/types.js";
import { CompilerExtension } from "./pipeline/types.js";

//#region src/contract.d.ts
/** Structural Standard Schema v1 interface compatible with Zod, Valibot, ArkType, etc. */
interface StandardSchemaV1<Input = unknown, Output = Input> {
  readonly '~standard': {
    readonly version: 1;
    readonly vendor: string;
    readonly validate: (value: unknown) => {
      readonly value: Output;
      readonly issues?: undefined;
    } | {
      readonly issues: readonly {
        readonly message: string;
        readonly path?: readonly (PropertyKey | {
          readonly key: PropertyKey;
        })[] | undefined;
      }[];
    } | Promise<unknown>;
    readonly types?: {
      readonly input: Input;
      readonly output: Output;
    } | undefined;
  };
}
interface ContractTokenRule {
  readonly type: TokenType;
  readonly required?: boolean | undefined;
  readonly schema?: StandardSchemaV1 | undefined;
  readonly description?: string | undefined;
}
interface ContractContrastPairSpec {
  readonly fg: string;
  readonly bg: string;
  readonly usage: 'body' | 'text' | 'large' | 'non-text';
}
interface ThemeContractSpec {
  readonly name?: string | undefined;
  readonly tokens: Readonly<Record<string, ContractTokenRule>>;
  readonly contrastPairs?: readonly ContractContrastPairSpec[] | undefined;
}
interface ThemeContract {
  readonly name?: string | undefined;
  readonly tokens: Readonly<Record<string, ContractTokenRule>>;
  readonly contrastPairs: readonly ContractContrastPairSpec[];
}
/**
 * Defines an immutable theme schema contract specifying required token paths, types, optional
 * Standard Schema v1 validators, and semantic contrast pairs.
 */
declare function defineContract(spec: ThemeContractSpec): ThemeContract;
/**
 * Validates a {@link ResolvedTheme} against a {@link ThemeContract}, returning structured
 * diagnostics (never mutating `resolved` or `contract`).
 */
declare function validateThemeContract(contract: ThemeContract, resolved: ResolvedTheme): readonly Diagnostic[];
/**
 * Wraps a {@link ThemeContract} as a deterministic `validate-output` {@link CompilerExtension}.
 */
declare function createContractValidatorExtension(contract: ThemeContract): CompilerExtension;
//#endregion
export { ContractContrastPairSpec, ContractTokenRule, StandardSchemaV1, ThemeContract, ThemeContractSpec, createContractValidatorExtension, defineContract, validateThemeContract };
```

### File `dist/define.d.ts`

```dts
import { AutoComplete, GroupTokenType, SysPatch, SysTreeInput, ThemeDefinition, TokenTreeInput, Tokenized, WellKnownSys } from "./types.js";

//#region src/define.d.ts
/** Имя корневой группы токенов: известные well-known + любая своя строка. */
type GroupName = AutoComplete<keyof WellKnownSys & string>;
/**
 * Wraps every leaf of a token tree in a frozen branded {@link Token} carrying the full
 * path `[group, ...keys]`.
 */
declare function defineTokens<const T extends TokenTreeInput, const G extends GroupName = GroupName>(group: G, tree: T): Tokenized<T, GroupTokenType<G>>;
/** Configuration for {@link defineTheme}. */
interface ThemeConfig<TSys extends SysTreeInput, TTheme extends string = string> {
  /** Base sys-contract: the full set of tokens every theme shares. */
  base: TSys;
  /** Named partial patches; each key must exist in `base` (checked at runtime). */
  themes?: Record<TTheme, SysPatch<TSys>> | undefined;
  /**
   * Overrides the color-scheme convention (P-D16); a theme named `dark` defaults to `dark`.
   */
  schemes?: Partial<Record<NoInfer<TTheme> | 'base', 'light' | 'dark'>> | undefined;
}
declare function defineTheme<const TSys extends SysTreeInput = never>(config: ThemeConfig<NoInfer<TSys>>): ThemeDefinition<NoInfer<TSys>>;
declare function defineTheme<const TSys extends SysTreeInput, const TTheme extends string = never>(config: ThemeConfig<TSys, TTheme>): ThemeDefinition<TSys, TTheme>;
/** Returns declared theme names in deterministic code-unit order without prototype keys. */
declare function themeNames<TTheme extends string = string>(def: ThemeDefinition<SysTreeInput, TTheme>): readonly TTheme[];
//#endregion
export { GroupName, ThemeConfig, defineTheme, defineTokens, themeNames };
```

### File `dist/diagnostics/aggregate.d.ts`

```dts
import { Diagnostic } from "./types.js";

//#region src/diagnostics/aggregate.d.ts
/**
 * Canonicalize a list for consumers. Input order is preserved: formatters must not
 * re-sort. Each item is redacted/frozen so a later pretty/json pass cannot leak payload
 * or mutate severity.
 */
declare function aggregateDiagnostics(diagnostics: readonly Diagnostic[]): readonly Diagnostic[];
//#endregion
export { aggregateDiagnostics };
```

### File `dist/diagnostics/catalog.d.ts`

```dts
//#region src/diagnostics/catalog.d.ts
/**
 * Known diagnostic codes. Evolution is additive: unknown codes stay opaque strings
 * and must round-trip. Removing or renaming a published code is a breaking change.
 */
declare const DIAGNOSTIC_CODES: readonly ["THEMEPLY_REF_CYCLE", "THEMEPLY_REF_NOT_FOUND", "THEMEPLY_REF_DEPTH", "THEMEPLY_NAME_COLLISION", "THEMEPLY_BAD_VALUE", "THEMEPLY_DTCG_PARSE", "THEMEPLY_DTCG_UNKNOWN_TYPE", "THEMEPLY_DTCG_UNSUPPORTED_REF", "THEMEPLY_DTCG_UNSUPPORTED_ROOT", "THEMEPLY_DTCG_UNSUPPORTED_EXTENDS", "THEMEPLY_DTCG_EXTENSIONS_NOT_CARRIED", "THEMEPLY_DTCG_LOSSY_IMPORT", "THEMEPLY_DTCG_UNRESOLVED_ALIAS", "THEMEPLY_DTCG_EMPTY_IMPORT", "THEMEPLY_DTCG_UNRECOGNIZED_VALUE", "THEMEPLY_DTCG_COMPOSITE_UNSUPPORTED", "THEMEPLY_DTCG_TYPOGRAPHY_PARTIAL", "THEMEPLY_DTCG_UNSAFE_KEY", "THEMEPLY_DTCG_UNEXPECTED_NODE", "THEMEPLY_DTCG_BUNDLE_RESOLVER", "THEMEPLY_DTCG_BUNDLE_HEURISTIC", "THEMEPLY_DTCG_THEME_UNKNOWN_PATH", "THEMEPLY_DTCG_EXPORT_UNREPRESENTABLE", "THEMEPLY_DTCG_EXPORT_TEXT_DEGRADED", "THEMEPLY_DTCG_NAME_COLLISION", "THEMEPLY_UNSAFE_PATH", "THEMEPLY_UNSAFE_CSS_TOKEN", "THEMEPLY_BAD_COLOR", "THEMEPLY_PATCH_UNSAFE_VALUE", "THEMEPLY_PATCH_LIMIT", "THEMEPLY_PATCH_POLICY", "THEMEPLY_PATCH_UNICODE", "THEMEPLY_PATCH_CYCLE", "THEMEPLY_PATCH_PARSE", "THEMEPLY_CONTRAST_WCAG_AA", "THEMEPLY_CONTRAST_WCAG_INDETERMINATE", "THEMEPLY_CONTRAST_APCA_ADVISORY", "THEMEPLY_CONTRAST_BAD_COLOR", "THEMEPLY_CHECK_COVERAGE", "THEMEPLY_CHECK_HARDCODE", "THEMEPLY_SYS_LITERAL_FORBIDDEN", "THEMEPLY_COMPONENT_USES_PRIMITIVE", "THEMEPLY_INTERNAL", "THEMEPLY_EXTENSION_COLLISION", "THEMEPLY_EXTENSION_CACHE", "THEMEPLY_EXTENSION_ASYNC", "THEMEPLY_VALIDATION_FAILED", "THEMEPLY_QUERY_UNKNOWN_TOKEN", "THEMEPLY_QUERY_GRAPH_TRUNCATED"];
//#endregion
export { DIAGNOSTIC_CODES };
```

### File `dist/diagnostics/format.d.ts`

```dts
import { Diagnostic, DiagnosticFormat } from "./types.js";

//#region src/diagnostics/format.d.ts
/** Render diagnostics. Never changes severity or ordering of the input list. */
declare function formatDiagnostics(diagnostics: readonly Diagnostic[], format?: DiagnosticFormat): string;
//#endregion
export { formatDiagnostics };
```

### File `dist/diagnostics/from-legacy.d.ts`

```dts
import { Diagnostic, DiagnosticProvenance } from "./types.js";
import { GraphIssue } from "../graph/build.js";
import { DTCGDiagnostic } from "../dtcg/diagnostics.js";
import { ThemeplyError } from "../errors.js";

//#region src/diagnostics/from-legacy.d.ts
declare function diagnosticFromThemeplyError(error: ThemeplyError, extras?: {
  readonly provenance?: DiagnosticProvenance;
  readonly source?: Diagnostic['source'];
}): Diagnostic;
declare function diagnosticFromDtcg(diagnostic: DTCGDiagnostic, extras?: {
  readonly provenance?: DiagnosticProvenance;
  readonly source?: Diagnostic['source'];
}): Diagnostic;
declare function diagnosticFromGraphIssue(issue: GraphIssue): Diagnostic;
declare function diagnosticsFromGraphIssues(issues: readonly GraphIssue[]): readonly Diagnostic[];
declare function diagnosticFromUnknown(error: unknown, extras?: {
  readonly provenance?: DiagnosticProvenance;
  readonly source?: Diagnostic['source'];
}): Diagnostic;
//#endregion
export { diagnosticFromDtcg, diagnosticFromGraphIssue, diagnosticFromThemeplyError, diagnosticFromUnknown, diagnosticsFromGraphIssues };
```

### File `dist/diagnostics/types.d.ts`

```dts
//#region src/diagnostics/types.d.ts
/**
 * Structured compiler diagnostic (P1.4). Serializable, framework-free.
 * Machines consume `code` and fields; formatters must not change severity or order.
 */
declare const DIAGNOSTIC_SCHEMA_VERSION: 1;
type DiagnosticSeverity = 'error' | 'warning' | 'info';
type DiagnosticFormat = 'pretty' | 'plain' | 'json' | 'github';
type DiagnosticStage = 'authoring' | 'dtcg' | 'graph' | 'normalize' | 'validate' | 'resolve' | 'transform' | 'validate-output' | 'emit' | 'serialize' | 'tenant' | 'check' | 'adapter';
interface SourceLocation {
  readonly file?: string;
  readonly line?: number;
  readonly column?: number;
  readonly jsonPointer?: string;
}
interface RelatedLocation {
  readonly message?: string;
  readonly path?: readonly string[];
  readonly source?: SourceLocation;
}
interface DiagnosticProvenance {
  readonly stage?: DiagnosticStage;
  readonly producer?: string;
}
interface Diagnostic {
  readonly code: string;
  readonly severity: DiagnosticSeverity;
  readonly message: string;
  readonly path?: readonly string[];
  readonly source?: SourceLocation;
  readonly related?: readonly RelatedLocation[];
  readonly hint?: string;
  readonly documentation?: string;
  readonly provenance?: DiagnosticProvenance;
}
interface DiagnosticFormatter {
  readonly format: DiagnosticFormat;
  render(diagnostics: readonly Diagnostic[]): string;
}
interface DiagnosticReport {
  readonly schemaVersion: typeof DIAGNOSTIC_SCHEMA_VERSION;
  readonly diagnostics: readonly Diagnostic[];
}
//#endregion
export { DIAGNOSTIC_SCHEMA_VERSION, Diagnostic, DiagnosticFormat, DiagnosticFormatter, DiagnosticProvenance, DiagnosticReport, DiagnosticSeverity, DiagnosticStage, RelatedLocation, SourceLocation };
```

### File `dist/dtcg/color.d.ts`

```dts
import { DTCGColorValue } from "./types.js";

//#region src/dtcg/color.d.ts
/**
 * Parses a CSS color string into the DTCG 2025.10 structural form. Covers all 14 spec
 * `colorSpace` values without conversion (hex/`rgb()` → `srgb`, plus `oklch()`, `hsl()`,
 * `hwb()`, `lab()`, `lch()`, `oklab()`, `color(<space> …)`) and CSS named colors. `oklch()`
 * additionally gets a zero-dep `hex` fallback (gamut-mapped per CSS Color 4 §13.2). Returns
 * `null` for anything unparsable (`var()`, `color-mix()`, unknown keyword) so the caller can
 * keep the original string as a legacy value plus a warning.
 *
 * @param css a CSS color string
 */
declare function parseColor(css: string): DTCGColorValue | null;
declare function formatColor(v: DTCGColorValue): string;
//#endregion
export { formatColor, parseColor };
```

### File `dist/dtcg/diagnostics.d.ts`

```dts
//#region src/dtcg/diagnostics.d.ts
/**
 * Structured DTCG interchange diagnostics (P0.1).
 * Emitters record explicit codes directly without regex message scraping.
 */
type DTCGDiagnosticSeverity = 'error' | 'warning' | 'info';
type DTCGDiagnosticCode = 'THEMEPLY_DTCG_UNKNOWN_TYPE' | 'THEMEPLY_DTCG_UNSUPPORTED_REF' | 'THEMEPLY_DTCG_UNSUPPORTED_ROOT' | 'THEMEPLY_DTCG_UNSUPPORTED_EXTENDS' | 'THEMEPLY_DTCG_EXTENSIONS_NOT_CARRIED' | 'THEMEPLY_DTCG_LOSSY_IMPORT' | 'THEMEPLY_DTCG_UNRESOLVED_ALIAS' | 'THEMEPLY_DTCG_EMPTY_IMPORT' | 'THEMEPLY_DTCG_UNRECOGNIZED_VALUE' | 'THEMEPLY_DTCG_COMPOSITE_UNSUPPORTED' | 'THEMEPLY_DTCG_TYPOGRAPHY_PARTIAL' | 'THEMEPLY_DTCG_UNSAFE_KEY' | 'THEMEPLY_DTCG_UNEXPECTED_NODE' | 'THEMEPLY_DTCG_BUNDLE_RESOLVER' | 'THEMEPLY_DTCG_BUNDLE_HEURISTIC' | 'THEMEPLY_DTCG_THEME_UNKNOWN_PATH' | 'THEMEPLY_DTCG_EXPORT_UNREPRESENTABLE' | 'THEMEPLY_DTCG_EXPORT_TEXT_DEGRADED';
interface DTCGDiagnostic {
  readonly code: DTCGDiagnosticCode;
  readonly severity: DTCGDiagnosticSeverity;
  readonly message: string;
  readonly path?: readonly string[];
}
//#endregion
export { DTCGDiagnostic, DTCGDiagnosticCode, DTCGDiagnosticSeverity };
```

### File `dist/dtcg/from-dtcg.d.ts`

```dts
import { ThemeDefinition } from "../types.js";
import { IrDocument } from "../model/ir.js";
import { DTCGDiagnostic } from "./diagnostics.js";
import { DTCGDocument } from "./types.js";

//#region src/dtcg/from-dtcg.d.ts
/** Options for {@link fromDTCG}. */
interface FromDTCGOptions {
  /** Explicit base filename in multi-file bundles. */
  base?: string | undefined;
  /** Explicit map `themeName -> filename` in multi-file bundles. */
  themes?: Record<string, string> | undefined;
  /** Empty import behavior: `'warn'` (default) or `'error'` (`ThemeplyError('DTCG_PARSE')`). */
  onEmpty?: 'warn' | 'error' | undefined;
  /** Allow lossy imports (dropped third-party `$extensions`, unsupported composites). Default `false`. */
  allowLossy?: boolean | undefined;
  /** Resolver Module 2025.10 modifier inputs (`modifierName -> contextName`) to flatten multi-axis bundles. */
  inputs?: Readonly<Record<string, string>> | undefined;
}
/** Import result carrying runtime `ThemeDefinition`, canonical `IrDocument`, warnings & diagnostics. */
interface FromDTCGResult {
  definition: ThemeDefinition;
  document: IrDocument;
  warnings: string[];
  diagnostics: DTCGDiagnostic[];
}
/**
 * Imports a DTCG Format 2025.10 document (or a multi-file bundle) into a runtime
 * {@link ThemeDefinition} and canonical {@link IrDocument} plus structured diagnostics.
 */
declare function fromDTCG(files: DTCGDocument | Record<string, DTCGDocument>, opts?: FromDTCGOptions): FromDTCGResult;
//#endregion
export { FromDTCGOptions, FromDTCGResult, fromDTCG };
```

### File `dist/dtcg/to-dtcg.d.ts`

```dts
import { ThemeDefinition } from "../types.js";
import { IrDocument } from "../model/ir.js";
import { DTCGDiagnostic } from "./diagnostics.js";
import { DTCGDocument } from "./types.js";

//#region src/dtcg/to-dtcg.d.ts
/** Export options for {@link toDTCG}. */
interface ToDTCGOptions {
  /** Emit one patch file per theme (`<theme>.tokens.json`). Default `true`; `false` emits base only. */
  splitThemes?: boolean | undefined;
  /** Emit `themeply.resolver.json` (Resolver Module 2025.10). Default `true` when themes exist. */
  resolverFile?: boolean | undefined;
}
/** Export bundle: `<filename> -> DTCGDocument` + structured warnings/diagnostics. */
interface DTCGExport {
  files: Record<string, DTCGDocument>;
  warnings: string[];
  diagnostics: DTCGDiagnostic[];
}
/**
 * Exports a {@link ThemeDefinition} or {@link IrDocument} to DTCG Format 2025.10 multi-file bundle.
 */
declare function toDTCG(input: ThemeDefinition | IrDocument, opts?: ToDTCGOptions): DTCGExport;
//#endregion
export { DTCGExport, ToDTCGOptions, toDTCG };
```

### File `dist/dtcg/types.d.ts`

```dts
//#region src/dtcg/types.d.ts
/**
 * Минимальные структурные типы DTCG-документа (P1.7).
 *
 * Это НЕ публичная поверхность пакета (P1.8 их не реэкспортирует) — только внутренний
 * контракт мостов `to-dtcg`/`from-dtcg` и микро-парсера цвета. Форма — по DTCG Format
 * Module 2025.10 (https://www.designtokens.org/TR/2025.10/format/), скоуп v1 — P-D15.
 */
/**
 * Структурная форма цвета DTCG 2025.10 (Color module).
 * `colorSpace` — идентификатор CSS Color 4 (`srgb`, `oklch`, `display-p3`, …);
 * `components` — числа, длина/диапазоны зависят от colorSpace (srgb: 3 × [0,1]);
 * `alpha` — опционален (деф. 1); `hex` — опциональный 6-значный fallback без альфы.
 */
interface DTCGColorValue {
  colorSpace: string;
  components: number[];
  alpha?: number;
  hex?: string;
}
/** DTCG-документ: дерево групп/токенов/`$`-полей. */
type DTCGDocument = Record<string, unknown>;
//#endregion
export { DTCGColorValue, DTCGDocument };
```

### File `dist/errors.d.ts`

```dts
import { Diagnostic } from "./diagnostics/types.js";

//#region src/errors.d.ts
/** Коды ошибок ядра Themeply (P1.1) — расширяются по мере реализации P1.2–P1.7. */
declare const THEMEPLY_ERROR_CODES: readonly ["CYCLE", "UNKNOWN_PATH", "BAD_VALUE", "NAME_COLLISION", "DTCG_PARSE", "UNSAFE_PATH", "UNSAFE_CSS_TOKEN", "BAD_COLOR", "DTCG_NAME_COLLISION", "DTCG_LOSSY_IMPORT", "UNSUPPORTED_TENANT_TYPE", "PATCH_LIMIT", "PATCH_POLICY", "PATCH_UNICODE", "PATCH_CYCLE", "EXTENSION_COLLISION", "EXTENSION_CACHE", "EXTENSION_ASYNC", "VALIDATION_FAILED"];
type ThemeplyErrorCode = (typeof THEMEPLY_ERROR_CODES)[number];
interface ThemeplyErrorOptions {
  readonly path?: readonly string[] | undefined;
  readonly hint?: string | undefined;
  readonly cause?: unknown | undefined;
  readonly diagnostics?: readonly Diagnostic[] | undefined;
}
/** Единая ошибка пакета: код + сообщение (публичная поверхность — сообщение на английском). */
declare class ThemeplyError extends Error {
  readonly code: ThemeplyErrorCode;
  readonly path?: readonly string[];
  readonly hint?: string;
  readonly diagnostics?: readonly Diagnostic[];
  constructor(code: ThemeplyErrorCode, message: string, options?: ThemeplyErrorOptions);
}
//#endregion
export { THEMEPLY_ERROR_CODES, ThemeplyError, ThemeplyErrorCode, ThemeplyErrorOptions };
```

### File `dist/extend.d.ts`

```dts
import { SysPatch, SysTreeInput, ThemeDefinition, TokenTreeInput } from "./types.js";

//#region src/extend.d.ts
interface ExtendThemeExtension<TSys extends SysTreeInput = SysTreeInput, TTheme extends string = string> {
  readonly base?: SysPatch<TSys> | SysTreeInput | undefined;
  readonly themes?: Readonly<Record<TTheme, SysPatch<TSys> | TokenTreeInput>> | undefined;
  readonly schemes?: Partial<Record<TTheme | 'base', 'light' | 'dark'>> | undefined;
}
/**
 * Immutably extends a {@link ThemeDefinition} with additional or overridden base tokens,
 * theme patches, and color-scheme mappings without mutating `parent`.
 */
declare function extendTheme<TParentSys extends SysTreeInput = SysTreeInput, TParentTheme extends string = string, TExtTheme extends string = TParentTheme>(parent: ThemeDefinition<TParentSys, TParentTheme>, extension: ExtendThemeExtension<TParentSys, TExtTheme>): ThemeDefinition<SysTreeInput, TParentTheme | TExtTheme>;
//#endregion
export { ExtendThemeExtension, extendTheme };
```

### File `dist/graph/build.d.ts`

```dts
import { IrDocument, IrPath, IrToken } from "../model/ir.js";

//#region src/graph/build.d.ts
/** Alias depth bound: a chain longer than this is treated as a policy failure, not a hang. */
declare const GRAPH_MAX_DEPTH = 256;
type GraphEdgeKind = 'alias';
interface GraphEdge {
  readonly from: string;
  readonly to: string;
  readonly kind: GraphEdgeKind;
}
type GraphIssue = {
  readonly code: 'CYCLE';
  readonly nodes: readonly string[];
  readonly paths: readonly IrPath[];
} | {
  readonly code: 'MISSING_REF';
  readonly from: string;
  readonly ref: IrPath;
} | {
  readonly code: 'DEPTH';
  readonly from: string;
  readonly depth: number;
};
interface IrGraph {
  readonly nodes: ReadonlyMap<string, IrToken>;
  readonly edges: readonly GraphEdge[];
  readonly adjacency: ReadonlyMap<string, readonly string[]>;
  readonly issues: readonly GraphIssue[];
  /** Canonical ids in deterministic topological order (identity tie-break). */
  readonly order: readonly string[];
}
declare function compareCanonicalId(a: string, b: string): number;
declare function comparePath(a: IrPath, b: IrPath): number;
/**
 * Build canonical base graph and aggregate scoped issues across base and theme overlays.
 */
declare function buildGraph(doc: IrDocument): IrGraph;
declare function graphHasBlockingIssue(graph: IrGraph): boolean;
//#endregion
export { GRAPH_MAX_DEPTH, GraphEdge, GraphEdgeKind, GraphIssue, IrGraph, buildGraph, compareCanonicalId, comparePath, graphHasBlockingIssue };
```

### File `dist/model/ir.d.ts`

```dts
import { TextStyleValue, TokenType } from "../types.js";

//#region src/model/ir.d.ts
/** Canonical token identity: JSON.stringify of the path tuple (ADR ir-identity). */
type IrPath = readonly string[];
declare function canonicalId(path: IrPath): string;
interface IrSource {
  readonly kind: 'dsl' | 'dtcg';
  readonly file?: string | undefined;
  readonly pointer?: string | undefined;
}
interface IrMetadata {
  readonly description?: string | undefined;
  readonly deprecated?: boolean | string | undefined;
  readonly extensions?: Readonly<Record<string, unknown>> | undefined;
}
type IrValue = {
  readonly kind: 'literal';
  readonly type: TokenType;
  readonly value: string | number;
} | {
  readonly kind: 'composite';
  readonly type: 'text';
  readonly value: Readonly<TextStyleValue>;
} | {
  readonly kind: 'alias';
  readonly ref: IrPath;
};
interface IrToken {
  readonly id: string;
  readonly path: IrPath;
  readonly type: TokenType;
  readonly value: IrValue;
  readonly source: IrSource;
  readonly metadata: IrMetadata;
}
interface IrDocument {
  readonly tokens: readonly IrToken[];
  /** Canonical ids that belong to `ThemeDefinition.sys` (palette-only refs are omitted). */
  readonly sysIds: readonly string[];
  readonly themes: Readonly<Record<string, readonly IrToken[]>>;
  /** Per-theme ref-only targets referenced by theme patches (scoped per theme, never emitted in :root). */
  readonly themeRefs?: Readonly<Record<string, readonly IrToken[]>> | undefined;
  readonly schemes: Readonly<Record<string, 'light' | 'dark'>>;
}
//#endregion
export { IrDocument, IrMetadata, IrPath, IrSource, IrToken, IrValue, canonicalId };
```

### File `dist/naming.d.ts`

```dts
import { CssVarName, CssVarRef, Token } from "./types.js";

//#region src/naming.d.ts
/** Опции именования переменных. */
interface NamingOptions {
  /** Префикс после '--': prefix 'to' → '--to-color-primary'. Деф. ''. */
  prefix?: string | undefined;
}
/**
 * Namespace-таблица: группа модели Themeply → CSS-namespace (канон Tailwind v4 + расширения).
 * Данные, не if-каскад — единственный источник соответствия. Проверено по
 * https://tailwindcss.com/docs/theme (namespaces `--color-*`/`--spacing-*`/`--text-*`/
 * `--font-weight-*`/`--tracking-*`/`--leading-*`/`--radius-*`/`--shadow-*`/`--ease-*`/
 * `--breakpoint-*`, 2026-07-08). `gradient`/`z`/`duration` — расширения Themeply (в Tailwind
 * отдельного namespace нет).
 */
declare const NAMESPACE_TABLE: Readonly<Record<string, string>>;
/**
 * Канонический сегмент-трансформер. Правила (Code Guidance P1.3):
 *  1. camelCase → kebab: 'bgBase' → 'bg-base' (граница строчная/цифра → Прописная);
 *  2. буква→цифра — дефис ('size2xl' → 'size-2xl'); цифра→буква — БЕЗ дефиса ('2xl' → '2xl');
 *  3. разделители '.', '_', пробел → '-' ('1.5' → '1-5', дробные spacing-шаги);
 *  4. результат — lowercase; повторные дефисы схлопнуть; ведущие/хвостовые убрать.
 *
 * Форма '2xl' (цифра→буква без дефиса) — прямой канон Tailwind (`--text-2xl`,
 * `--breakpoint-2xl`), а не донорский баг '2-xl' (R-01 §2–3). Донорская форма живёт
 * изолированно в aliases/legacy-v0.ts.
 */
declare function kebabSegment(segment: string): string;
/**
 * Builds the CSS custom-property name for a token path.
 *
 * The first segment is the group name (mapped through {@link NAMESPACE_TABLE}); the rest are
 * kebab-cased and joined. For a `text` composite token this returns the base (font-size) name;
 * use {@link formatTextVarNames} to also get the double-dash line-height companion.
 *
 * @param path full token path `[group, ...keys]`
 * @param opts optional prefix
 */
declare function formatVarName(path: readonly string[], opts?: NamingOptions): CssVarName;
/**
 * Returns a typed `var(--…)` reference for a token — for use in component CSS (P2) and adapters
 * (P4). References the token's base (size) name.
 *
 * @param token the token to reference
 * @param opts optional prefix (must match the prefix used when the theme was resolved)
 */
declare function cssVar(token: Token, opts?: NamingOptions): CssVarRef;
//#endregion
export { NAMESPACE_TABLE, NamingOptions, cssVar, formatVarName, kebabSegment };
```

### File `dist/patch-grammar.d.ts`

```dts
import { TokenType } from "./types.js";

//#region src/patch-grammar.d.ts
/** Composite text-значение патча (уже нормализовано — `lineHeight` всегда строка на выходе,
 *  даже если тенант прислал число, RAW-число коэрсится в `validateTenantTextValue`). */
interface TextStyleTenantValue {
  size: string;
  lineHeight?: string;
}
/**
 * Типы, допустимые в tenant-патче v1 (P-D70, дизайн-решение фазы). `shadow`/`gradient`/
 * `cubicBezier` — свободно-форменные CSS-строки, высший риск инъекции — остаются
 * operator-controlled; `applyThemePatch` бросает `UNSUPPORTED_TENANT_TYPE`, не молча
 * пропускает (tenant не должен думать, что кастомизация применилась).
 */
declare const ALLOWED_TENANT_TYPES: ReadonlySet<TokenType>;
//#endregion
export { ALLOWED_TENANT_TYPES, TextStyleTenantValue };
```

### File `dist/patch-policy.d.ts`

```dts
//#region src/patch-policy.d.ts
/**
 * Single source of tenant-patch security policy (P0.3). Grammar (`patch-grammar.ts`),
 * JSON Schema (`schema.ts`) and runtime (`patch.ts`) consume this immutable table —
 * three allowlists are forbidden (drift = a hole).
 *
 * Trust levels: `branding` (default, narrowest public option) · `extended` · `trusted`
 * (`trusted` is opt-in owner configuration, never implicit).
 */
declare const TENANT_TRUST_LEVELS: readonly ["branding", "extended", "trusted"];
type TenantTrustLevel = (typeof TENANT_TRUST_LEVELS)[number];
/** Default public policy — the narrowest safe option. `trusted` requires explicit selection. */
declare const DEFAULT_TENANT_TRUST: TenantTrustLevel;
interface TenantPatchBounds {
  /** Maximum object nesting from the patch root (root = 0). Rejected before deep recursion. */
  readonly maxDepth: number;
  /** Maximum own-property count across the whole patch tree. */
  readonly maxKeys: number;
  /** Maximum UTF-16 length of any string value (and of number-coerced strings). */
  readonly maxValueLength: number;
  /** Maximum UTF-16 length of any object key. */
  readonly maxKeyLength: number;
}
interface TenantPatchPolicy {
  readonly trust: TenantTrustLevel;
  readonly bounds: TenantPatchBounds;
  readonly allowPrimitivePaths: boolean;
  readonly allowInternalPaths: boolean;
  /** Token-object references in a patch (JS API only). JSON tenants cannot send these. */
  readonly allowTokenReferences: boolean;
  /** Optional allowlist of dotted token paths or prefixes overriding trust/primitive gates (internal paths stay guarded). */
  readonly allowPaths?: readonly string[] | undefined;
  /** Optional denylist of dotted token paths or prefixes taking precedence over allowPaths and trust gates. */
  readonly denyPaths?: readonly string[] | undefined;
}
interface TenantPatchPolicyOptions {
  readonly trust?: TenantTrustLevel | undefined;
  readonly allowPaths?: readonly string[] | undefined;
  readonly denyPaths?: readonly string[] | undefined;
}
declare const TENANT_PATCH_POLICIES: Readonly<Record<TenantTrustLevel, TenantPatchPolicy>>;
declare function resolveTenantPatchPolicy(trustOrOptions?: TenantTrustLevel | TenantPatchPolicyOptions): TenantPatchPolicy;
//#endregion
export { DEFAULT_TENANT_TRUST, TENANT_PATCH_POLICIES, TENANT_TRUST_LEVELS, TenantPatchBounds, TenantPatchPolicy, TenantPatchPolicyOptions, TenantTrustLevel, resolveTenantPatchPolicy };
```

### File `dist/patch.d.ts`

```dts
import { CssVarName, ResolvedTheme, TokenTreeInput } from "./types.js";
import { TenantPatchPolicyOptions, TenantTrustLevel } from "./patch-policy.js";

//#region src/patch.d.ts
/** Options for {@link applyThemePatch} / {@link serializeThemePatch}. */
interface ApplyPatchOptions {
  /** Rule selector (default `':root'`). */
  selector?: string | undefined;
  /** Cascade layer name, or `false` (default) to emit unwrapped rules. */
  layer?: string | false | undefined;
  /** Trust policy level or scoped override options. Default `'branding'`. */
  policy?: TenantTrustLevel | TenantPatchPolicyOptions | undefined;
}
/** `serializeThemePatch` shares all options of {@link ApplyPatchOptions}. */
type SerializePatchOptions = ApplyPatchOptions;
/** Validated result of a flat single-scope {@link applyThemePatch}. */
interface ApplyPatchResult {
  readonly vars: Readonly<Record<CssVarName, string>>;
  readonly css: string;
}
/** Layered multi-tenant patch covering base overrides and named theme overrides. */
interface TenantThemePatch {
  readonly base?: TokenTreeInput | undefined;
  readonly themes?: Readonly<Record<string, TokenTreeInput>> | undefined;
}
/** Options for {@link composeTenantTheme} / {@link applyTenantThemePatch}. */
interface ComposeTenantOptions extends ApplyPatchOptions {
  /** Attribute name for `[attr="theme"]` blocks (default `'data-theme'`). */
  themeAttribute?: string | undefined;
}
/** Multi-tenant composition output preserving strict precedence and per-scope isolation. */
interface ComposeTenantResult {
  readonly base: Readonly<Record<CssVarName, string>>;
  readonly themes: Readonly<Record<string, Readonly<Record<CssVarName, string>>>>;
  readonly resolvedThemes: Readonly<Record<string, Readonly<Record<CssVarName, string>>>>;
  readonly css: string;
}
/**
 * Validates a flat tenant sys-patch against `base`'s resolved token grammar and turns it into
 * frozen `{ vars, css }`. Empty `{}` patch returns empty `vars` and `":root {\n\n}\n"`.
 */
declare function applyThemePatch(base: ResolvedTheme, patch: TokenTreeInput, opts?: ApplyPatchOptions): ApplyPatchResult;
/** `.css` convenience wrapper over {@link applyThemePatch}. */
declare function serializeThemePatch(base: ResolvedTheme, patch: TokenTreeInput, opts?: SerializePatchOptions): string;
/**
 * Multi-tenant theme composer enforcing strict precedence:
 * **Library base → Tenant base → Library theme override → Tenant theme override**.
 * Empty theme scopes are omitted cleanly from both maps and serialized CSS.
 */
declare function composeTenantTheme(base: ResolvedTheme, tenant?: TenantThemePatch, opts?: ComposeTenantOptions): ComposeTenantResult;
/** Layered tenant patch applicator accepting `{ base?, themes? }` overrides cleanly. */
declare function applyTenantThemePatch(base: ResolvedTheme, patch: TenantThemePatch, opts?: ComposeTenantOptions): ComposeTenantResult;
//#endregion
export { ApplyPatchOptions, ApplyPatchResult, ComposeTenantOptions, ComposeTenantResult, SerializePatchOptions, TenantThemePatch, applyTenantThemePatch, applyThemePatch, composeTenantTheme, serializeThemePatch };
```

### File `dist/pipeline/types.d.ts`

```dts
import { ResolvedTheme, SysTreeInput, ThemeDefinition } from "../types.js";
import { Diagnostic } from "../diagnostics/types.js";
import { IrDocument } from "../model/ir.js";
import { NamingOptions } from "../naming.js";
import { ResolveOptions } from "../resolve.js";
import { SerializeCssOptions } from "../serialize.js";

//#region src/pipeline/types.d.ts
/** Compiler version contributing to every fingerprint. Keep in lockstep with package.json. */
declare const COMPILER_VERSION = "0.0.0";
declare const COMPILER_STAGES: readonly ["normalize", "validate", "resolve", "transform", "validate-output", "emit"];
type CompilerStage = (typeof COMPILER_STAGES)[number];
type ExtensionCapability = 'normalizer' | 'validator' | 'transform' | 'format';
/** Formatters receive resolved output only — they cannot re-resolve a theme. */
interface FormatInput {
  readonly resolved: ResolvedTheme;
  readonly options: Readonly<SerializeCssOptions>;
}
interface CompilerExtension {
  readonly name: string;
  readonly version: string;
  readonly apiVersion: 1;
  readonly stage: CompilerStage;
  readonly capability: ExtensionCapability;
  /** Required cache contribution. Empty/missing is rejected. */
  readonly cacheKey: string;
  readonly deterministic: true;
  readonly order?: number | undefined;
  /** Must be omitted or false. Async hooks are rejected (sync-first). */
  readonly async?: boolean | undefined;
  readonly normalize?: ((document: IrDocument) => IrDocument) | undefined;
  readonly validate?: ((input: {
    readonly document: IrDocument;
    readonly resolved?: ResolvedTheme;
  }) => readonly Diagnostic[]) | undefined;
  readonly transform?: ((resolved: ResolvedTheme, document: IrDocument) => ResolvedTheme) | undefined;
  readonly format?: ((input: FormatInput) => string) | undefined;
}
interface CompilerOptions {
  readonly resolve?: ResolveOptions | undefined;
  readonly serialize?: SerializeCssOptions | undefined;
  /**
   * Cache contribution for a custom `resolve.aliases` function.
   * Built-in `'legacy-v0'` needs no extra key.
   */
  readonly aliasesCacheKey?: string | undefined;
  readonly extensions?: readonly CompilerExtension[] | undefined;
}
interface DeclaredExtension {
  readonly name: string;
  readonly version: string;
  readonly apiVersion: 1;
  readonly stage: CompilerStage;
  readonly capability: ExtensionCapability;
  readonly cacheKey: string;
  readonly deterministic: true;
  readonly order: number;
  readonly async: false;
}
interface CompilerContext {
  readonly compilerVersion: typeof COMPILER_VERSION;
  readonly stages: typeof COMPILER_STAGES;
  readonly resolve: Readonly<NamingOptions & Pick<ResolveOptions, 'refLayer'>> & {
    readonly aliases: 'legacy-v0' | 'custom' | undefined;
    readonly aliasesCacheKey?: string | undefined;
  };
  readonly serialize: Readonly<Required<Omit<SerializeCssOptions, 'layer' | 'banner' | 'colorSchemeStrategy'>> & {
    readonly layer: string | false;
    readonly banner: string | false;
    readonly colorSchemeStrategy: 'selector' | 'light-dark' | 'hybrid';
  }>;
  readonly extensions: readonly DeclaredExtension[];
}
interface CompileResult<TTheme extends string = string> {
  readonly document: IrDocument;
  readonly resolved: ResolvedTheme<TTheme>;
  readonly css: string;
  readonly artifacts: Readonly<Record<string, string>>;
  readonly fingerprint: string;
  readonly diagnostics: readonly Diagnostic[];
  readonly context: CompilerContext;
}
interface Compiler {
  readonly context: CompilerContext;
  compile<TSys extends SysTreeInput = SysTreeInput, TTheme extends string = string>(theme: ThemeDefinition<TSys, TTheme> | IrDocument): CompileResult<TTheme>;
}
//#endregion
export { COMPILER_STAGES, COMPILER_VERSION, CompileResult, Compiler, CompilerContext, CompilerExtension, CompilerOptions, CompilerStage, DeclaredExtension, ExtensionCapability, FormatInput };
```

### File `dist/resolve.d.ts`

```dts
import { ResolvedTheme, SysTreeInput, ThemeDefinition } from "./types.js";
import { NamingOptions } from "./naming.js";
import { AliasesOption } from "./aliases/legacy-v0.js";

//#region src/resolve.d.ts
/** Resolver options: naming prefix, legacy aliases, and ref-layer emission strategy. */
interface ResolveOptions extends NamingOptions {
  /** Legacy aliases: `'legacy-v0'` | custom rule function | `undefined` (none). */
  aliases?: AliasesOption | undefined;
  /**
   * Ref-layer emission mode (P-D13):
   *  - `'referenced'` (default) — emit only direct alias targets as CSS vars;
   *  - `'all'` — emit every transitively reachable ref token;
   *  - `'inline'` — inline final resolved values into sys tokens with no ref vars.
   */
  refLayer?: 'referenced' | 'all' | 'inline' | undefined;
}
/**
 * Collapses all Token reference chains of a theme definition, validates values, applies the
 * naming engine once, and returns a deeply frozen {@link ResolvedTheme}.
 */
declare function resolveTheme<TTheme extends string = string>(def: ThemeDefinition<SysTreeInput, TTheme>, opts?: ResolveOptions): ResolvedTheme<TTheme>;
//#endregion
export { ResolveOptions, resolveTheme };
```

### File `dist/schema.d.ts`

```dts
import { ResolvedTheme } from "./types.js";
import { TenantPatchPolicyOptions, TenantTrustLevel } from "./patch-policy.js";

//#region src/schema.d.ts
/** Один узел JSON Schema — либо группа (`object`), либо лист (per-type `pattern`/composite `text`). */
type JsonSchemaNode = Readonly<Record<string, unknown>>;
/** Форма, которую строит {@link tenantThemeSchema} (подмножество draft 2020-12, используемых ключей). */
interface JsonSchema {
  readonly $schema: 'https://json-schema.org/draft/2020-12/schema';
  readonly type: 'object';
  readonly additionalProperties: false;
  readonly properties: Readonly<Record<string, JsonSchemaNode>>;
  readonly propertyNames: JsonSchemaNode;
  readonly maxProperties: number;
}
/** Options for {@link tenantThemeSchema}. `policy` defaults to `branding`; `trusted` is opt-in. */
interface TenantSchemaOptions {
  readonly policy?: TenantTrustLevel | TenantPatchPolicyOptions | undefined;
}
declare function tenantThemeSchema(base: ResolvedTheme, opts?: TenantSchemaOptions): JsonSchema;
//#endregion
export { JsonSchema, JsonSchemaNode, TenantSchemaOptions, tenantThemeSchema };
```

### File `dist/serialize.d.ts`

```dts
import { ResolvedTheme } from "./types.js";

//#region src/serialize.d.ts
/** Опции сериализатора. Все значения по умолчанию воспроизводят канон D6/D8/D14. */
interface SerializeCssOptions {
  /** Cascade layer name of the wrapper; `false` disables `@layer`. Default `'themeply.tokens'` (D8). */
  layer?: string | false | undefined;
  /** Selector of the base block. Default `':root'`. */
  selector?: string | undefined;
  /** Attribute driving theme blocks. Default `'data-theme'` (D6). */
  themeAttribute?: string | undefined;
  /**
   * Emit `@custom-media --<prefix><name>` for every breakpoint. Default `true` (D14).
   * NOT Baseline: requires `postcss-custom-media` or Lightning CSS at the consumer (R-11 §4).
   */
  emitCustomMedia?: boolean | undefined;
  /** Prefix of `@custom-media` names. Default `'bp-'`. */
  customMediaPrefix?: string | undefined;
  /** Emit `color-scheme` in `:root` and theme blocks. Default `true` (D6). */
  emitColorScheme?: boolean | undefined;
  /**
   * `@property` registration: `'none'` (default) or `'color'` — registers every base color
   * token with `syntax:"<color>"`, `inherits:true` and `initial-value` set to the token's
   * final value (never `var()`). Static-schema / dynamic-values pattern (R-11 §5); required
   * for smoothly animatable theme swaps.
   */
  emitProperty?: 'none' | 'color' | undefined;
  /**
   * Color-scheme emission strategy for light/dark themes:
   * - `'selector'` (default) — emit explicit `[themeAttribute="..."]` override blocks;
   * - `'light-dark'` — emit CSS Color 5 `light-dark(<light>, <dark>)` in `:root` for shared literal color tokens;
   * - `'hybrid'` — emit `light-dark(...)` in `:root` AND keep `[themeAttribute="..."]` selector blocks.
   */
  colorSchemeStrategy?: 'selector' | 'light-dark' | 'hybrid' | undefined;
  /** Leading banner comment; `false` omits it. Default `'/* generated by @themeply/core *​/'`. */
  banner?: string | false | undefined;
}
/**
 * Checks whether a CSS color value is computationally independent for `@property` `initial-value`
 * (CSS Properties & Values API Level 1): rejects `var()`, `light-dark()`, `currentColor` anywhere
 * in the expression, CSS-wide keywords, and CSS Color 4 system colors.
 */
declare function isComputationallyIndependentColor(value: string): boolean;
/**
 * Serializes a {@link ResolvedTheme} into deterministic static CSS: an optional `@layer`
 * wrapper, the base `:root` block (`color-scheme` + variables + legacy aliases), one
 * `[data-theme="…"]` block per theme patch, and optional top-level `@custom-media` /
 * `@property` at-rules. The same resolved theme always produces byte-for-byte identical
 * output. The function performs no naming and no reference resolution — it reads names and
 * values verbatim from the resolved theme (P-D14).
 *
 * @param resolved output of `resolveTheme`
 * @param opts layer/selector/attribute names and at-rule toggles
 * @example
 * ```ts
 * const css = serializeThemeCss(resolved, { layer: 'themeply.tokens' })
 * // "@layer themeply.tokens { :root { color-scheme: light; --color-bg-page: … } }"
 * ```
 */
declare function serializeThemeCss(resolved: ResolvedTheme, opts?: SerializeCssOptions): string;
//#endregion
export { SerializeCssOptions, isComputationallyIndependentColor, serializeThemeCss };
```

### File `dist/sheet-applier.d.ts`

```dts
//#region src/sheet-applier.d.ts
/**
 * Constructable Stylesheets (`adoptedStyleSheets`) runtime applier with `@layer` cascade
 * isolation, Shadow DOM support, CSP-safe `<style>` fallback, and strict CSS-safety validation.
 */
interface ConstructableSheetLike {
  replaceSync(text: string): void;
}
interface SheetTargetLike {
  adoptedStyleSheets?: ConstructableSheetLike[];
  head?: {
    appendChild(node: unknown): unknown;
  } | null;
  appendChild?(node: unknown): unknown;
  createElement?(tag: string): {
    textContent: string | null;
    setAttribute(name: string, value: string): void;
    remove?(): void;
  };
  defaultView?: {
    CSSStyleSheet?: new () => ConstructableSheetLike;
  } | null;
  ownerDocument?: {
    createElement(tag: string): {
      textContent: string | null;
      setAttribute(name: string, value: string): void;
      remove?(): void;
    };
  } | null;
}
interface SheetApplierOptions {
  /** Target `Document` or `ShadowRoot`. Defaults to `globalThis.document` when available. */
  readonly target?: SheetTargetLike | undefined;
  /** CSS rule selector for `apply(vars)`. Default `':root'`. */
  readonly selector?: string | undefined;
  /** Cascade layer wrapping emitted rules, or `false` to emit unwrapped rules. Default `'themeply.tenant'`. */
  readonly layer?: string | false | undefined;
  /** Optional CSP nonce applied when falling back to an injected `<style>` element. */
  readonly nonce?: string | undefined;
}
interface SheetApplier {
  apply(vars: Readonly<Record<string, string>>): void;
  applyCss(css: string): void;
  clear(): void;
  dispose(): void;
}
/**
 * Creates a stylesheet-backed runtime applier using Constructable Stylesheets (`adoptedStyleSheets`)
 * with automatic fallback to `<style data-themeply-runtime>` when `adoptedStyleSheets` is unavailable.
 */
declare function createSheetApplier(options?: SheetApplierOptions): SheetApplier;
//#endregion
export { ConstructableSheetLike, SheetApplier, SheetApplierOptions, SheetTargetLike, createSheetApplier };
```

### File `dist/types.d.ts`

```dts
//#region src/types.d.ts
/**
 * Модель типов Themeply (P1.1): branded Token, well-known sys-группы, выход резолвера.
 */
/**
 * Realm-safe branding symbol (shared across Vitest/jiti/CJS-ESM realms, still excluded
 * from public package entrypoints so structural literals cannot spoof Token).
 */
declare const TOKEN_BRAND: unique symbol;
/** Автокомплит известных значений без запрета произвольных строк. */
type AutoComplete<T extends string> = T | (string & {});
/** 10 типов ядра v1 (подмножество DTCG-13 + собственный composite 'text'). */
type TokenType = 'color' | 'dimension' | 'number' | 'fontFamily' | 'fontWeight' | 'duration' | 'cubicBezier' | 'shadow' | 'gradient' | 'text';
/** Composite text-токен: пара значений для double-dash companion (R-11 §3). */
interface TextStyleValue {
  /** font-size, строка с единицами: '1.5rem' */
  size: string;
  /** line-height: unitless-число или строка */
  lineHeight?: number | string | undefined;
}
type TokenLeafInput = string | number | TextStyleValue | Token;
interface TokenTreeInput {
  [key: string]: TokenLeafInput | TokenTreeInput;
}
/** Recursive token group constraint preserving leaf types across arbitrary nesting depth. */
type TokenGroupInput<Leaf extends TokenLeafInput> = {
  [key: string]: Leaf | TokenGroupInput<Leaf>;
};
/** Exact structural match for `TextStyleValue`: objects with extra keys (e.g. `{ size, radius }`) are nested groups. */
type IsExactTextStyle<V> = V extends TextStyleValue ? Exclude<keyof V, 'size' | 'lineHeight'> extends never ? true : false : false;
/** Type-level mirror of runtime `isLeaf`: primitives, branded `Token`, or exact `TextStyleValue`. */
type IsTokenLeaf<V> = V extends string | number | Token ? true : IsExactTextStyle<V>;
/** Лист после defineTokens/defineTheme. Иммутабелен (Object.freeze — P1.2). */
interface Token<TType extends TokenType = TokenType> {
  readonly [TOKEN_BRAND]: true;
  readonly type: TType;
  /** Полный путь от группы: ['color','forest','600'] */
  readonly path: readonly string[];
  /** Авторское значение; Token — если это ссылка на другой токен. */
  readonly value: string | number | TextStyleValue | Token;
}
/** Type guard: отличает Token от структурно похожего объекта по наличию бренд-символа. */
declare function isToken(v: unknown): v is Token;
/**
 * Type-level mirror of the runtime group → {@link TokenType} table (`GROUP_TYPE_MAP` in
 * `define.ts`, kept in sync by a `satisfies` check there).
 */
interface WellKnownGroupTypes {
  color: 'color';
  space: 'dimension';
  radius: 'dimension';
  text: 'text';
  font: 'fontFamily';
  fontWeight: 'fontWeight';
  tracking: 'dimension';
  leading: 'number';
  shadow: 'shadow';
  gradient: 'gradient';
  z: 'number';
  ease: 'cubicBezier';
  duration: 'duration';
  breakpoint: 'dimension';
}
/**
 * Token type a group forces on its leaves, or `undefined` when the group is not well-known.
 */
type GroupTokenType<G extends string> = string extends G ? TokenType : G extends keyof WellKnownGroupTypes ? WellKnownGroupTypes[G] : undefined;
/**
 * Static counterpart of the runtime value heuristic for groups outside the table.
 */
type InferLeafTokenType<V> = V extends Token<infer R> ? R : IsExactTextStyle<V> extends true ? 'text' : V extends number ? 'number' : TokenType;
/**
 * Дерево после оборачивания листьев. `TType` — тип, навязанный группой (well-known группа);
 * `undefined` — выводить тип каждого листа по значению.
 */
type Tokenized<T, TType extends TokenType | undefined = undefined> = { readonly [K in keyof T]: IsTokenLeaf<T[K]> extends true ? Token<TType extends TokenType ? TType : InferLeafTokenType<T[K]>> : Tokenized<T[K], TType> };
/** A wrapped sys tree: every root group is {@link Tokenized} with its group's token type. */
type TokenizedSys<TSys> = { readonly [G in keyof TSys]: Tokenized<TSys[G], G extends string ? GroupTokenType<G> : undefined> };
/** Well-known sys-группы (master §4.2). Каждая опциональна; поддерживает вложенные подгруппы. */
interface WellKnownSys {
  color?: TokenTreeInput;
  space?: TokenGroupInput<string | Token>;
  radius?: TokenGroupInput<string | Token>;
  text?: TokenGroupInput<TextStyleValue | Token>;
  font?: TokenGroupInput<string | Token>;
  fontWeight?: TokenGroupInput<number | string | Token>;
  tracking?: TokenGroupInput<string | Token>;
  leading?: TokenGroupInput<number | string | Token>;
  shadow?: TokenGroupInput<string | Token>;
  gradient?: TokenGroupInput<string | Token>;
  z?: TokenGroupInput<number | Token>;
  ease?: TokenGroupInput<string | Token>;
  duration?: TokenGroupInput<string | Token>;
  breakpoint?: TokenGroupInput<string | Token>;
}
type SysTreeInput = WellKnownSys & {
  [group: string]: TokenTreeInput | undefined;
};
/** Глубокий частичный патч sys-дерева (тема/тенант). Ключи ⊆ базового дерева. */
type SysPatch<T> = { [K in keyof T]?: IsTokenLeaf<NonNullable<T[K]>> extends true ? TokenLeafInput : string extends keyof NonNullable<T[K]> ? TokenTreeInput : SysPatch<NonNullable<T[K]>> };
/** Определение темы (выход defineTheme — P1.2). */
interface ThemeDefinition<TSys extends SysTreeInput = SysTreeInput, TTheme extends string = string> {
  readonly sys: TokenizedSys<TSys>;
  readonly themes: Readonly<Record<TTheme, SysPatch<TSys>>>;
  readonly schemes: Readonly<Record<string, 'light' | 'dark'>>;
}
/** Брендированная var()-ссылка. */
type CssVarRef = `var(--${string})`;
type CssVarName = `--${string}`;
interface ResolvedToken {
  readonly path: readonly string[];
  readonly varName: CssVarName;
  readonly type: TokenType;
  /** Финальное CSS-значение (цепочки ссылок схлопнуты). */
  readonly value: string;
  /** varName непосредственной цели ссылки — для var-chain эмита (P-D13). */
  readonly ref?: CssVarName | undefined;
}
interface ResolvedTheme<TTheme extends string = string> {
  readonly tokens: readonly ResolvedToken[];
  readonly themes: Readonly<Record<TTheme, readonly ResolvedToken[]>>;
  readonly aliases: ReadonlyArray<{
    alias: CssVarName;
    target: CssVarName;
  }>;
  readonly breakpoints: Readonly<Record<string, {
    value: string;
    px: number | null;
  }>>;
  /** Плоский словарь базы varName→value — вход applier'а и адаптеров. */
  readonly vars: Readonly<Record<string, string>>;
  readonly schemes: Readonly<Record<string, 'light' | 'dark'>>;
  /** Direct CSS-variable dependents per target variable in deterministic order. */
  readonly dependents?: Readonly<Record<CssVarName, readonly CssVarName[]>> | undefined;
}
//#endregion
export { AutoComplete, CssVarName, CssVarRef, GroupTokenType, InferLeafTokenType, IsExactTextStyle, IsTokenLeaf, ResolvedTheme, ResolvedToken, SysPatch, SysTreeInput, TOKEN_BRAND, TextStyleValue, ThemeDefinition, Token, TokenGroupInput, TokenLeafInput, TokenTreeInput, TokenType, Tokenized, TokenizedSys, WellKnownGroupTypes, WellKnownSys, isToken };
```

## Export `./anti-fouc`

<!-- types: ./dist/public/anti-fouc.d.ts -->

### File `dist/public/anti-fouc.d.ts`

```dts
import { THEMEPLY_ERROR_CODES, ThemeplyError, ThemeplyErrorCode, ThemeplyErrorOptions } from "../errors.js";
import { DEFAULT_ATTRIBUTE, DEFAULT_DARK_THEME, DEFAULT_LIGHT_THEME, DEFAULT_STORAGE_KEY, ResolveThemePreferenceInput, ResolvedThemePreference, SYSTEM_PREFERENCE, ThemeInitScriptOptions, asThemeName, resolveThemePreference, themeInitScript } from "../anti-fouc/index.js";
export { DEFAULT_ATTRIBUTE, DEFAULT_DARK_THEME, DEFAULT_LIGHT_THEME, DEFAULT_STORAGE_KEY, type ResolveThemePreferenceInput, type ResolvedThemePreference, SYSTEM_PREFERENCE, THEMEPLY_ERROR_CODES, type ThemeInitScriptOptions, ThemeplyError, type ThemeplyErrorCode, type ThemeplyErrorOptions, asThemeName, resolveThemePreference, themeInitScript };
```

### File `dist/anti-fouc/index.d.ts`

```dts
//#region src/anti-fouc/index.d.ts
/** Shared defaults between SSR/build-time anti-FOUC injection and runtime `@themeply/vue` state. */
declare const DEFAULT_STORAGE_KEY = "themeply-theme";
declare const DEFAULT_ATTRIBUTE = "data-theme";
declare const DEFAULT_DARK_THEME = "dark";
declare const DEFAULT_LIGHT_THEME = "light";
declare const SYSTEM_PREFERENCE = "system";
/**
 * Classifies whether `value` is a usable non-blank theme name without trimming whitespace.
 * Preserves whitespace-intact parity between the inline anti-FOUC IIFE and runtime initialization.
 */
declare function asThemeName(value: unknown): string | undefined;
interface ResolveThemePreferenceInput {
  readonly stored?: unknown;
  readonly default?: string | undefined;
  readonly themes?: readonly string[] | undefined;
  readonly systemDark: boolean;
  readonly darkTheme?: string | undefined;
  readonly lightTheme?: string | undefined;
}
interface ResolvedThemePreference {
  readonly preference: string;
  readonly theme: string;
}
/**
 * Shared preference -> active theme resolver used by both `@themeply/core/anti-fouc` and `@themeply/vue`.
 */
declare function resolveThemePreference(input: ResolveThemePreferenceInput): ResolvedThemePreference;
interface ThemeInitScriptOptions {
  /** `localStorage` key, `'themeply-theme'` by default; `null` disables `localStorage` reads. */
  readonly storageKey?: string | null | undefined;
  /** DOM attribute set on `<html>`, `'data-theme'` by default (must match `^data-[a-z][a-z0-9-]*$`). */
  readonly attribute?: string | undefined;
  /** Theme name applied when OS prefers dark. Default `'dark'`. */
  readonly darkTheme?: string | undefined;
  /** Theme name applied when OS prefers light. Default `'light'`. */
  readonly lightTheme?: string | undefined;
  /** Fallback preference when nothing is persisted (`'system'` or theme name). Default `'system'`. */
  readonly default?: string | undefined;
  /** Closed set of valid theme names. When specified, unknown persisted values are ignored. */
  readonly themes?: readonly string[] | undefined;
}
/**
 * Generates a single-statement deterministic anti-FOUC IIFE (without `<script>` wrapper).
 * Isolates `localStorage.getItem` errors so sandboxed/private browsers still resolve the fallback theme.
 */
declare function themeInitScript(options?: ThemeInitScriptOptions): string;
//#endregion
export { DEFAULT_ATTRIBUTE, DEFAULT_DARK_THEME, DEFAULT_LIGHT_THEME, DEFAULT_STORAGE_KEY, ResolveThemePreferenceInput, ResolvedThemePreference, SYSTEM_PREFERENCE, ThemeInitScriptOptions, asThemeName, resolveThemePreference, themeInitScript };
```

### File `dist/diagnostics/types.d.ts`

```dts
//#region src/diagnostics/types.d.ts
/**
 * Structured compiler diagnostic (P1.4). Serializable, framework-free.
 * Machines consume `code` and fields; formatters must not change severity or order.
 */
declare const DIAGNOSTIC_SCHEMA_VERSION: 1;
type DiagnosticSeverity = 'error' | 'warning' | 'info';
type DiagnosticFormat = 'pretty' | 'plain' | 'json' | 'github';
type DiagnosticStage = 'authoring' | 'dtcg' | 'graph' | 'normalize' | 'validate' | 'resolve' | 'transform' | 'validate-output' | 'emit' | 'serialize' | 'tenant' | 'check' | 'adapter';
interface SourceLocation {
  readonly file?: string;
  readonly line?: number;
  readonly column?: number;
  readonly jsonPointer?: string;
}
interface RelatedLocation {
  readonly message?: string;
  readonly path?: readonly string[];
  readonly source?: SourceLocation;
}
interface DiagnosticProvenance {
  readonly stage?: DiagnosticStage;
  readonly producer?: string;
}
interface Diagnostic {
  readonly code: string;
  readonly severity: DiagnosticSeverity;
  readonly message: string;
  readonly path?: readonly string[];
  readonly source?: SourceLocation;
  readonly related?: readonly RelatedLocation[];
  readonly hint?: string;
  readonly documentation?: string;
  readonly provenance?: DiagnosticProvenance;
}
interface DiagnosticFormatter {
  readonly format: DiagnosticFormat;
  render(diagnostics: readonly Diagnostic[]): string;
}
interface DiagnosticReport {
  readonly schemaVersion: typeof DIAGNOSTIC_SCHEMA_VERSION;
  readonly diagnostics: readonly Diagnostic[];
}
//#endregion
export { DIAGNOSTIC_SCHEMA_VERSION, Diagnostic, DiagnosticFormat, DiagnosticFormatter, DiagnosticProvenance, DiagnosticReport, DiagnosticSeverity, DiagnosticStage, RelatedLocation, SourceLocation };
```

### File `dist/errors.d.ts`

```dts
import { Diagnostic } from "./diagnostics/types.js";

//#region src/errors.d.ts
/** Коды ошибок ядра Themeply (P1.1) — расширяются по мере реализации P1.2–P1.7. */
declare const THEMEPLY_ERROR_CODES: readonly ["CYCLE", "UNKNOWN_PATH", "BAD_VALUE", "NAME_COLLISION", "DTCG_PARSE", "UNSAFE_PATH", "UNSAFE_CSS_TOKEN", "BAD_COLOR", "DTCG_NAME_COLLISION", "DTCG_LOSSY_IMPORT", "UNSUPPORTED_TENANT_TYPE", "PATCH_LIMIT", "PATCH_POLICY", "PATCH_UNICODE", "PATCH_CYCLE", "EXTENSION_COLLISION", "EXTENSION_CACHE", "EXTENSION_ASYNC", "VALIDATION_FAILED"];
type ThemeplyErrorCode = (typeof THEMEPLY_ERROR_CODES)[number];
interface ThemeplyErrorOptions {
  readonly path?: readonly string[] | undefined;
  readonly hint?: string | undefined;
  readonly cause?: unknown | undefined;
  readonly diagnostics?: readonly Diagnostic[] | undefined;
}
/** Единая ошибка пакета: код + сообщение (публичная поверхность — сообщение на английском). */
declare class ThemeplyError extends Error {
  readonly code: ThemeplyErrorCode;
  readonly path?: readonly string[];
  readonly hint?: string;
  readonly diagnostics?: readonly Diagnostic[];
  constructor(code: ThemeplyErrorCode, message: string, options?: ThemeplyErrorOptions);
}
//#endregion
export { THEMEPLY_ERROR_CODES, ThemeplyError, ThemeplyErrorCode, ThemeplyErrorOptions };
```

## Export `./authoring`

<!-- types: ./dist/public/authoring.d.ts -->

### File `dist/public/authoring.d.ts`

```dts
import { AutoComplete, CssVarName, CssVarRef, GroupTokenType, InferLeafTokenType, SysPatch, SysTreeInput, TextStyleValue, ThemeDefinition, Token, TokenLeafInput, TokenTreeInput, TokenType, Tokenized, TokenizedSys, WellKnownGroupTypes, WellKnownSys, isToken } from "../types.js";
import { ThemeConfig, defineTheme, defineTokens, themeNames } from "../define.js";
import { ExtendThemeExtension, extendTheme } from "../extend.js";
import { NAMESPACE_TABLE, NamingOptions, cssVar, formatVarName, kebabSegment } from "../naming.js";
import { ContractContrastPairSpec, ContractTokenRule, StandardSchemaV1, ThemeContract, ThemeContractSpec, defineContract } from "../contract.js";
import { AxesThemeConfig, AxesThemeDefinition, AxisBinding, CompoundVariant, ThemeAxisConfig, defineAxesTheme } from "../axes.js";
import { THEMEPLY_ERROR_CODES, ThemeplyError, ThemeplyErrorCode, ThemeplyErrorOptions } from "../errors.js";
export { type AutoComplete, type AxesThemeConfig, type AxesThemeDefinition, type AxisBinding, type CompoundVariant, type ContractContrastPairSpec, type ContractTokenRule, type CssVarName, type CssVarRef, type ExtendThemeExtension, type GroupTokenType, type InferLeafTokenType, NAMESPACE_TABLE, type NamingOptions, type StandardSchemaV1, type SysPatch, type SysTreeInput, THEMEPLY_ERROR_CODES, type TextStyleValue, type ThemeAxisConfig, type ThemeConfig, type ThemeContract, type ThemeContractSpec, type ThemeDefinition, ThemeplyError, type ThemeplyErrorCode, type ThemeplyErrorOptions, type Token, type TokenLeafInput, type TokenTreeInput, type TokenType, type Tokenized, type TokenizedSys, type WellKnownGroupTypes, type WellKnownSys, cssVar, defineAxesTheme, defineContract, defineTheme, defineTokens, extendTheme, formatVarName, isToken, kebabSegment, themeNames };
```

### File `dist/aliases/legacy-v0.d.ts`

```dts
import { CssVarName } from "../types.js";

//#region src/aliases/legacy-v0.d.ts
/**
 * Возвращает легаси-имя переменной для канонического пути или null (алиас не нужен).
 *
 * Правила v0 (R-01 §Naming):
 *  - `color.<роль…>` → семантика без префикса 'color-': `['color','bg','page']` → `--bg-page`,
 *    `['color','primary']` → `--primary`;
 *  - `text.<s>` → `--size-<донорский kebab>`: `['text','2xl']` → `--size-2-xl` (донорские стили
 *    ссылаются на `--size-2-xl`; финальная сверка формы — P5 по diff переменных);
 *  - `space.*` / `radius.*` / `z.*` → null: донорское имя (`--spacing-*`/`--radius-*`/`--z-*`)
 *    уже совпадает с каноническим, отдельный алиас не нужен;
 *  - остальные группы → null.
 */
declare function legacyV0Alias(path: readonly string[]): CssVarName | null;
/** Функция-правило легаси-моста: путь → имя переменной или null. */
type AliasRule = (path: readonly string[]) => CssVarName | null;
/** Опция алиасов резолвера (P1.4): встроенный пресет 'legacy-v0' или своя функция-правило. */
type AliasesOption = 'legacy-v0' | AliasRule;
//#endregion
export { AliasRule, AliasesOption, legacyV0Alias };
```

### File `dist/axes.d.ts`

```dts
import { CssVarName, ResolvedTheme, ResolvedToken, SysPatch, SysTreeInput, ThemeDefinition, TokenTreeInput } from "./types.js";
import { ResolveOptions } from "./resolve.js";
import { SerializeCssOptions } from "./serialize.js";

//#region src/axes.d.ts
type AxisBinding = {
  readonly kind: 'attribute';
  readonly attribute: string;
} | {
  readonly kind: 'media';
  readonly queries: Readonly<Record<string, string>>;
} | {
  readonly kind: 'selector';
  readonly selectors: Readonly<Record<string, string>>;
} | {
  readonly kind: 'container';
  readonly name?: string | undefined;
  readonly queries: Readonly<Record<string, string>>;
};
interface ThemeAxisConfig<TSys extends SysTreeInput = SysTreeInput, TContext extends string = string> {
  readonly default: TContext;
  readonly binding?: AxisBinding | undefined;
  readonly schemes?: Partial<Record<TContext, 'light' | 'dark'>> | undefined;
  readonly contexts: Readonly<Record<TContext, SysPatch<TSys> | TokenTreeInput>>;
}
type AxisContextName<TAxis> = TAxis extends {
  readonly contexts: infer C;
} ? keyof C & string : string;
interface CompoundVariant<TSys extends SysTreeInput = SysTreeInput, TAxesMap extends Record<string, ThemeAxisConfig<TSys, string>> = Record<string, ThemeAxisConfig<TSys, string>>> {
  readonly when: Partial<{ readonly [K in keyof TAxesMap]: AxisContextName<TAxesMap[K]> | readonly AxisContextName<TAxesMap[K]>[] }>;
  readonly scheme?: 'light' | 'dark' | undefined;
  readonly patch: SysPatch<TSys> | TokenTreeInput;
}
interface AxesThemeConfig<TSys extends SysTreeInput = SysTreeInput, TAxesMap extends Record<string, ThemeAxisConfig<NoInfer<TSys>, string>> = Record<string, ThemeAxisConfig<NoInfer<TSys>, string>>> {
  readonly base: TSys;
  readonly axes: TAxesMap;
  readonly variants?: readonly CompoundVariant<NoInfer<TSys>, NoInfer<TAxesMap>>[] | undefined;
  readonly baseScheme?: 'light' | 'dark' | undefined;
}
interface AxesThemeDefinition<TSys extends SysTreeInput = SysTreeInput, TAxesMap extends Record<string, ThemeAxisConfig<TSys, string>> = Record<string, ThemeAxisConfig<TSys, string>>> {
  readonly baseDefinition: ThemeDefinition<TSys, string>;
  readonly axisOrder: readonly (keyof TAxesMap & string)[];
  readonly axes: TAxesMap;
  readonly variants: readonly CompoundVariant<TSys, TAxesMap>[];
}
interface ResolvedAxisContext {
  readonly axis: string;
  readonly context: string;
  readonly scheme?: 'light' | 'dark' | undefined;
  readonly tokens: readonly ResolvedToken[];
}
interface ResolvedCompoundVariant {
  readonly when: Readonly<Record<string, readonly string[]>>;
  readonly scheme?: 'light' | 'dark' | undefined;
  readonly tokens: readonly ResolvedToken[];
}
interface ResolvedAxesTheme {
  readonly base: ResolvedTheme<string>;
  readonly axisOrder: readonly string[];
  readonly bindings: Readonly<Record<string, AxisBinding>>;
  readonly defaults: Readonly<Record<string, string>>;
  readonly contexts: readonly ResolvedAxisContext[];
  readonly variants: readonly ResolvedCompoundVariant[];
}
interface SerializeAxesCssOptions extends Omit<SerializeCssOptions, 'themeAttribute'> {
  /** Generate descendant selectors for compound attribute rules (`[a][b], [a] [b], [b] [a]`). */
  readonly nestedScopes?: boolean | undefined;
}
/**
 * Defines a validated multi-axis theme with orthogonal axes (`mode`, `brand`, `density`, etc.)
 * and deterministic compound variants.
 */
declare function defineAxesTheme<const TSys extends SysTreeInput, const TAxesMap extends Record<string, ThemeAxisConfig<NoInfer<TSys>, string>>>(config: AxesThemeConfig<TSys, TAxesMap>): AxesThemeDefinition<TSys, TAxesMap>;
/**
 * Resolves a multi-axis theme definition without Cartesian explosion, validating DAGs across
 * all axes and compound variants.
 */
declare function resolveAxesTheme<TSys extends SysTreeInput = SysTreeInput, TAxesMap extends Record<string, ThemeAxisConfig<TSys, string>> = Record<string, ThemeAxisConfig<TSys, string>>>(def: AxesThemeDefinition<TSys, TAxesMap>, opts?: ResolveOptions): ResolvedAxesTheme;
/**
 * Serializes a {@link ResolvedAxesTheme} into deterministic CSS respecting axis bindings,
 * `@layer` wrapping, media/container queries, and compound variant specificity ordering.
 */
declare function serializeAxesCss(resolved: ResolvedAxesTheme, opts?: SerializeAxesCssOptions): string;
//#endregion
export { AxesThemeConfig, AxesThemeDefinition, AxisBinding, AxisContextName, CompoundVariant, ResolvedAxesTheme, ResolvedAxisContext, ResolvedCompoundVariant, SerializeAxesCssOptions, ThemeAxisConfig, defineAxesTheme, resolveAxesTheme, serializeAxesCss };
```

### File `dist/contract.d.ts`

```dts
import { ResolvedTheme, TokenType } from "./types.js";
import { Diagnostic } from "./diagnostics/types.js";
import { CompilerExtension } from "./pipeline/types.js";

//#region src/contract.d.ts
/** Structural Standard Schema v1 interface compatible with Zod, Valibot, ArkType, etc. */
interface StandardSchemaV1<Input = unknown, Output = Input> {
  readonly '~standard': {
    readonly version: 1;
    readonly vendor: string;
    readonly validate: (value: unknown) => {
      readonly value: Output;
      readonly issues?: undefined;
    } | {
      readonly issues: readonly {
        readonly message: string;
        readonly path?: readonly (PropertyKey | {
          readonly key: PropertyKey;
        })[] | undefined;
      }[];
    } | Promise<unknown>;
    readonly types?: {
      readonly input: Input;
      readonly output: Output;
    } | undefined;
  };
}
interface ContractTokenRule {
  readonly type: TokenType;
  readonly required?: boolean | undefined;
  readonly schema?: StandardSchemaV1 | undefined;
  readonly description?: string | undefined;
}
interface ContractContrastPairSpec {
  readonly fg: string;
  readonly bg: string;
  readonly usage: 'body' | 'text' | 'large' | 'non-text';
}
interface ThemeContractSpec {
  readonly name?: string | undefined;
  readonly tokens: Readonly<Record<string, ContractTokenRule>>;
  readonly contrastPairs?: readonly ContractContrastPairSpec[] | undefined;
}
interface ThemeContract {
  readonly name?: string | undefined;
  readonly tokens: Readonly<Record<string, ContractTokenRule>>;
  readonly contrastPairs: readonly ContractContrastPairSpec[];
}
/**
 * Defines an immutable theme schema contract specifying required token paths, types, optional
 * Standard Schema v1 validators, and semantic contrast pairs.
 */
declare function defineContract(spec: ThemeContractSpec): ThemeContract;
/**
 * Validates a {@link ResolvedTheme} against a {@link ThemeContract}, returning structured
 * diagnostics (never mutating `resolved` or `contract`).
 */
declare function validateThemeContract(contract: ThemeContract, resolved: ResolvedTheme): readonly Diagnostic[];
/**
 * Wraps a {@link ThemeContract} as a deterministic `validate-output` {@link CompilerExtension}.
 */
declare function createContractValidatorExtension(contract: ThemeContract): CompilerExtension;
//#endregion
export { ContractContrastPairSpec, ContractTokenRule, StandardSchemaV1, ThemeContract, ThemeContractSpec, createContractValidatorExtension, defineContract, validateThemeContract };
```

### File `dist/define.d.ts`

```dts
import { AutoComplete, GroupTokenType, SysPatch, SysTreeInput, ThemeDefinition, TokenTreeInput, Tokenized, WellKnownSys } from "./types.js";

//#region src/define.d.ts
/** Имя корневой группы токенов: известные well-known + любая своя строка. */
type GroupName = AutoComplete<keyof WellKnownSys & string>;
/**
 * Wraps every leaf of a token tree in a frozen branded {@link Token} carrying the full
 * path `[group, ...keys]`.
 */
declare function defineTokens<const T extends TokenTreeInput, const G extends GroupName = GroupName>(group: G, tree: T): Tokenized<T, GroupTokenType<G>>;
/** Configuration for {@link defineTheme}. */
interface ThemeConfig<TSys extends SysTreeInput, TTheme extends string = string> {
  /** Base sys-contract: the full set of tokens every theme shares. */
  base: TSys;
  /** Named partial patches; each key must exist in `base` (checked at runtime). */
  themes?: Record<TTheme, SysPatch<TSys>> | undefined;
  /**
   * Overrides the color-scheme convention (P-D16); a theme named `dark` defaults to `dark`.
   */
  schemes?: Partial<Record<NoInfer<TTheme> | 'base', 'light' | 'dark'>> | undefined;
}
declare function defineTheme<const TSys extends SysTreeInput = never>(config: ThemeConfig<NoInfer<TSys>>): ThemeDefinition<NoInfer<TSys>>;
declare function defineTheme<const TSys extends SysTreeInput, const TTheme extends string = never>(config: ThemeConfig<TSys, TTheme>): ThemeDefinition<TSys, TTheme>;
/** Returns declared theme names in deterministic code-unit order without prototype keys. */
declare function themeNames<TTheme extends string = string>(def: ThemeDefinition<SysTreeInput, TTheme>): readonly TTheme[];
//#endregion
export { GroupName, ThemeConfig, defineTheme, defineTokens, themeNames };
```

### File `dist/diagnostics/types.d.ts`

```dts
//#region src/diagnostics/types.d.ts
/**
 * Structured compiler diagnostic (P1.4). Serializable, framework-free.
 * Machines consume `code` and fields; formatters must not change severity or order.
 */
declare const DIAGNOSTIC_SCHEMA_VERSION: 1;
type DiagnosticSeverity = 'error' | 'warning' | 'info';
type DiagnosticFormat = 'pretty' | 'plain' | 'json' | 'github';
type DiagnosticStage = 'authoring' | 'dtcg' | 'graph' | 'normalize' | 'validate' | 'resolve' | 'transform' | 'validate-output' | 'emit' | 'serialize' | 'tenant' | 'check' | 'adapter';
interface SourceLocation {
  readonly file?: string;
  readonly line?: number;
  readonly column?: number;
  readonly jsonPointer?: string;
}
interface RelatedLocation {
  readonly message?: string;
  readonly path?: readonly string[];
  readonly source?: SourceLocation;
}
interface DiagnosticProvenance {
  readonly stage?: DiagnosticStage;
  readonly producer?: string;
}
interface Diagnostic {
  readonly code: string;
  readonly severity: DiagnosticSeverity;
  readonly message: string;
  readonly path?: readonly string[];
  readonly source?: SourceLocation;
  readonly related?: readonly RelatedLocation[];
  readonly hint?: string;
  readonly documentation?: string;
  readonly provenance?: DiagnosticProvenance;
}
interface DiagnosticFormatter {
  readonly format: DiagnosticFormat;
  render(diagnostics: readonly Diagnostic[]): string;
}
interface DiagnosticReport {
  readonly schemaVersion: typeof DIAGNOSTIC_SCHEMA_VERSION;
  readonly diagnostics: readonly Diagnostic[];
}
//#endregion
export { DIAGNOSTIC_SCHEMA_VERSION, Diagnostic, DiagnosticFormat, DiagnosticFormatter, DiagnosticProvenance, DiagnosticReport, DiagnosticSeverity, DiagnosticStage, RelatedLocation, SourceLocation };
```

### File `dist/errors.d.ts`

```dts
import { Diagnostic } from "./diagnostics/types.js";

//#region src/errors.d.ts
/** Коды ошибок ядра Themeply (P1.1) — расширяются по мере реализации P1.2–P1.7. */
declare const THEMEPLY_ERROR_CODES: readonly ["CYCLE", "UNKNOWN_PATH", "BAD_VALUE", "NAME_COLLISION", "DTCG_PARSE", "UNSAFE_PATH", "UNSAFE_CSS_TOKEN", "BAD_COLOR", "DTCG_NAME_COLLISION", "DTCG_LOSSY_IMPORT", "UNSUPPORTED_TENANT_TYPE", "PATCH_LIMIT", "PATCH_POLICY", "PATCH_UNICODE", "PATCH_CYCLE", "EXTENSION_COLLISION", "EXTENSION_CACHE", "EXTENSION_ASYNC", "VALIDATION_FAILED"];
type ThemeplyErrorCode = (typeof THEMEPLY_ERROR_CODES)[number];
interface ThemeplyErrorOptions {
  readonly path?: readonly string[] | undefined;
  readonly hint?: string | undefined;
  readonly cause?: unknown | undefined;
  readonly diagnostics?: readonly Diagnostic[] | undefined;
}
/** Единая ошибка пакета: код + сообщение (публичная поверхность — сообщение на английском). */
declare class ThemeplyError extends Error {
  readonly code: ThemeplyErrorCode;
  readonly path?: readonly string[];
  readonly hint?: string;
  readonly diagnostics?: readonly Diagnostic[];
  constructor(code: ThemeplyErrorCode, message: string, options?: ThemeplyErrorOptions);
}
//#endregion
export { THEMEPLY_ERROR_CODES, ThemeplyError, ThemeplyErrorCode, ThemeplyErrorOptions };
```

### File `dist/extend.d.ts`

```dts
import { SysPatch, SysTreeInput, ThemeDefinition, TokenTreeInput } from "./types.js";

//#region src/extend.d.ts
interface ExtendThemeExtension<TSys extends SysTreeInput = SysTreeInput, TTheme extends string = string> {
  readonly base?: SysPatch<TSys> | SysTreeInput | undefined;
  readonly themes?: Readonly<Record<TTheme, SysPatch<TSys> | TokenTreeInput>> | undefined;
  readonly schemes?: Partial<Record<TTheme | 'base', 'light' | 'dark'>> | undefined;
}
/**
 * Immutably extends a {@link ThemeDefinition} with additional or overridden base tokens,
 * theme patches, and color-scheme mappings without mutating `parent`.
 */
declare function extendTheme<TParentSys extends SysTreeInput = SysTreeInput, TParentTheme extends string = string, TExtTheme extends string = TParentTheme>(parent: ThemeDefinition<TParentSys, TParentTheme>, extension: ExtendThemeExtension<TParentSys, TExtTheme>): ThemeDefinition<SysTreeInput, TParentTheme | TExtTheme>;
//#endregion
export { ExtendThemeExtension, extendTheme };
```

### File `dist/model/ir.d.ts`

```dts
import { TextStyleValue, TokenType } from "../types.js";

//#region src/model/ir.d.ts
/** Canonical token identity: JSON.stringify of the path tuple (ADR ir-identity). */
type IrPath = readonly string[];
declare function canonicalId(path: IrPath): string;
interface IrSource {
  readonly kind: 'dsl' | 'dtcg';
  readonly file?: string | undefined;
  readonly pointer?: string | undefined;
}
interface IrMetadata {
  readonly description?: string | undefined;
  readonly deprecated?: boolean | string | undefined;
  readonly extensions?: Readonly<Record<string, unknown>> | undefined;
}
type IrValue = {
  readonly kind: 'literal';
  readonly type: TokenType;
  readonly value: string | number;
} | {
  readonly kind: 'composite';
  readonly type: 'text';
  readonly value: Readonly<TextStyleValue>;
} | {
  readonly kind: 'alias';
  readonly ref: IrPath;
};
interface IrToken {
  readonly id: string;
  readonly path: IrPath;
  readonly type: TokenType;
  readonly value: IrValue;
  readonly source: IrSource;
  readonly metadata: IrMetadata;
}
interface IrDocument {
  readonly tokens: readonly IrToken[];
  /** Canonical ids that belong to `ThemeDefinition.sys` (palette-only refs are omitted). */
  readonly sysIds: readonly string[];
  readonly themes: Readonly<Record<string, readonly IrToken[]>>;
  /** Per-theme ref-only targets referenced by theme patches (scoped per theme, never emitted in :root). */
  readonly themeRefs?: Readonly<Record<string, readonly IrToken[]>> | undefined;
  readonly schemes: Readonly<Record<string, 'light' | 'dark'>>;
}
//#endregion
export { IrDocument, IrMetadata, IrPath, IrSource, IrToken, IrValue, canonicalId };
```

### File `dist/naming.d.ts`

```dts
import { CssVarName, CssVarRef, Token } from "./types.js";

//#region src/naming.d.ts
/** Опции именования переменных. */
interface NamingOptions {
  /** Префикс после '--': prefix 'to' → '--to-color-primary'. Деф. ''. */
  prefix?: string | undefined;
}
/**
 * Namespace-таблица: группа модели Themeply → CSS-namespace (канон Tailwind v4 + расширения).
 * Данные, не if-каскад — единственный источник соответствия. Проверено по
 * https://tailwindcss.com/docs/theme (namespaces `--color-*`/`--spacing-*`/`--text-*`/
 * `--font-weight-*`/`--tracking-*`/`--leading-*`/`--radius-*`/`--shadow-*`/`--ease-*`/
 * `--breakpoint-*`, 2026-07-08). `gradient`/`z`/`duration` — расширения Themeply (в Tailwind
 * отдельного namespace нет).
 */
declare const NAMESPACE_TABLE: Readonly<Record<string, string>>;
/**
 * Канонический сегмент-трансформер. Правила (Code Guidance P1.3):
 *  1. camelCase → kebab: 'bgBase' → 'bg-base' (граница строчная/цифра → Прописная);
 *  2. буква→цифра — дефис ('size2xl' → 'size-2xl'); цифра→буква — БЕЗ дефиса ('2xl' → '2xl');
 *  3. разделители '.', '_', пробел → '-' ('1.5' → '1-5', дробные spacing-шаги);
 *  4. результат — lowercase; повторные дефисы схлопнуть; ведущие/хвостовые убрать.
 *
 * Форма '2xl' (цифра→буква без дефиса) — прямой канон Tailwind (`--text-2xl`,
 * `--breakpoint-2xl`), а не донорский баг '2-xl' (R-01 §2–3). Донорская форма живёт
 * изолированно в aliases/legacy-v0.ts.
 */
declare function kebabSegment(segment: string): string;
/**
 * Builds the CSS custom-property name for a token path.
 *
 * The first segment is the group name (mapped through {@link NAMESPACE_TABLE}); the rest are
 * kebab-cased and joined. For a `text` composite token this returns the base (font-size) name;
 * use {@link formatTextVarNames} to also get the double-dash line-height companion.
 *
 * @param path full token path `[group, ...keys]`
 * @param opts optional prefix
 */
declare function formatVarName(path: readonly string[], opts?: NamingOptions): CssVarName;
/**
 * Returns a typed `var(--…)` reference for a token — for use in component CSS (P2) and adapters
 * (P4). References the token's base (size) name.
 *
 * @param token the token to reference
 * @param opts optional prefix (must match the prefix used when the theme was resolved)
 */
declare function cssVar(token: Token, opts?: NamingOptions): CssVarRef;
//#endregion
export { NAMESPACE_TABLE, NamingOptions, cssVar, formatVarName, kebabSegment };
```

### File `dist/pipeline/types.d.ts`

```dts
import { ResolvedTheme, SysTreeInput, ThemeDefinition } from "../types.js";
import { Diagnostic } from "../diagnostics/types.js";
import { IrDocument } from "../model/ir.js";
import { NamingOptions } from "../naming.js";
import { ResolveOptions } from "../resolve.js";
import { SerializeCssOptions } from "../serialize.js";

//#region src/pipeline/types.d.ts
/** Compiler version contributing to every fingerprint. Keep in lockstep with package.json. */
declare const COMPILER_VERSION = "0.0.0";
declare const COMPILER_STAGES: readonly ["normalize", "validate", "resolve", "transform", "validate-output", "emit"];
type CompilerStage = (typeof COMPILER_STAGES)[number];
type ExtensionCapability = 'normalizer' | 'validator' | 'transform' | 'format';
/** Formatters receive resolved output only — they cannot re-resolve a theme. */
interface FormatInput {
  readonly resolved: ResolvedTheme;
  readonly options: Readonly<SerializeCssOptions>;
}
interface CompilerExtension {
  readonly name: string;
  readonly version: string;
  readonly apiVersion: 1;
  readonly stage: CompilerStage;
  readonly capability: ExtensionCapability;
  /** Required cache contribution. Empty/missing is rejected. */
  readonly cacheKey: string;
  readonly deterministic: true;
  readonly order?: number | undefined;
  /** Must be omitted or false. Async hooks are rejected (sync-first). */
  readonly async?: boolean | undefined;
  readonly normalize?: ((document: IrDocument) => IrDocument) | undefined;
  readonly validate?: ((input: {
    readonly document: IrDocument;
    readonly resolved?: ResolvedTheme;
  }) => readonly Diagnostic[]) | undefined;
  readonly transform?: ((resolved: ResolvedTheme, document: IrDocument) => ResolvedTheme) | undefined;
  readonly format?: ((input: FormatInput) => string) | undefined;
}
interface CompilerOptions {
  readonly resolve?: ResolveOptions | undefined;
  readonly serialize?: SerializeCssOptions | undefined;
  /**
   * Cache contribution for a custom `resolve.aliases` function.
   * Built-in `'legacy-v0'` needs no extra key.
   */
  readonly aliasesCacheKey?: string | undefined;
  readonly extensions?: readonly CompilerExtension[] | undefined;
}
interface DeclaredExtension {
  readonly name: string;
  readonly version: string;
  readonly apiVersion: 1;
  readonly stage: CompilerStage;
  readonly capability: ExtensionCapability;
  readonly cacheKey: string;
  readonly deterministic: true;
  readonly order: number;
  readonly async: false;
}
interface CompilerContext {
  readonly compilerVersion: typeof COMPILER_VERSION;
  readonly stages: typeof COMPILER_STAGES;
  readonly resolve: Readonly<NamingOptions & Pick<ResolveOptions, 'refLayer'>> & {
    readonly aliases: 'legacy-v0' | 'custom' | undefined;
    readonly aliasesCacheKey?: string | undefined;
  };
  readonly serialize: Readonly<Required<Omit<SerializeCssOptions, 'layer' | 'banner' | 'colorSchemeStrategy'>> & {
    readonly layer: string | false;
    readonly banner: string | false;
    readonly colorSchemeStrategy: 'selector' | 'light-dark' | 'hybrid';
  }>;
  readonly extensions: readonly DeclaredExtension[];
}
interface CompileResult<TTheme extends string = string> {
  readonly document: IrDocument;
  readonly resolved: ResolvedTheme<TTheme>;
  readonly css: string;
  readonly artifacts: Readonly<Record<string, string>>;
  readonly fingerprint: string;
  readonly diagnostics: readonly Diagnostic[];
  readonly context: CompilerContext;
}
interface Compiler {
  readonly context: CompilerContext;
  compile<TSys extends SysTreeInput = SysTreeInput, TTheme extends string = string>(theme: ThemeDefinition<TSys, TTheme> | IrDocument): CompileResult<TTheme>;
}
//#endregion
export { COMPILER_STAGES, COMPILER_VERSION, CompileResult, Compiler, CompilerContext, CompilerExtension, CompilerOptions, CompilerStage, DeclaredExtension, ExtensionCapability, FormatInput };
```

### File `dist/resolve.d.ts`

```dts
import { ResolvedTheme, SysTreeInput, ThemeDefinition } from "./types.js";
import { NamingOptions } from "./naming.js";
import { AliasesOption } from "./aliases/legacy-v0.js";

//#region src/resolve.d.ts
/** Resolver options: naming prefix, legacy aliases, and ref-layer emission strategy. */
interface ResolveOptions extends NamingOptions {
  /** Legacy aliases: `'legacy-v0'` | custom rule function | `undefined` (none). */
  aliases?: AliasesOption | undefined;
  /**
   * Ref-layer emission mode (P-D13):
   *  - `'referenced'` (default) — emit only direct alias targets as CSS vars;
   *  - `'all'` — emit every transitively reachable ref token;
   *  - `'inline'` — inline final resolved values into sys tokens with no ref vars.
   */
  refLayer?: 'referenced' | 'all' | 'inline' | undefined;
}
/**
 * Collapses all Token reference chains of a theme definition, validates values, applies the
 * naming engine once, and returns a deeply frozen {@link ResolvedTheme}.
 */
declare function resolveTheme<TTheme extends string = string>(def: ThemeDefinition<SysTreeInput, TTheme>, opts?: ResolveOptions): ResolvedTheme<TTheme>;
//#endregion
export { ResolveOptions, resolveTheme };
```

### File `dist/serialize.d.ts`

```dts
import { ResolvedTheme } from "./types.js";

//#region src/serialize.d.ts
/** Опции сериализатора. Все значения по умолчанию воспроизводят канон D6/D8/D14. */
interface SerializeCssOptions {
  /** Cascade layer name of the wrapper; `false` disables `@layer`. Default `'themeply.tokens'` (D8). */
  layer?: string | false | undefined;
  /** Selector of the base block. Default `':root'`. */
  selector?: string | undefined;
  /** Attribute driving theme blocks. Default `'data-theme'` (D6). */
  themeAttribute?: string | undefined;
  /**
   * Emit `@custom-media --<prefix><name>` for every breakpoint. Default `true` (D14).
   * NOT Baseline: requires `postcss-custom-media` or Lightning CSS at the consumer (R-11 §4).
   */
  emitCustomMedia?: boolean | undefined;
  /** Prefix of `@custom-media` names. Default `'bp-'`. */
  customMediaPrefix?: string | undefined;
  /** Emit `color-scheme` in `:root` and theme blocks. Default `true` (D6). */
  emitColorScheme?: boolean | undefined;
  /**
   * `@property` registration: `'none'` (default) or `'color'` — registers every base color
   * token with `syntax:"<color>"`, `inherits:true` and `initial-value` set to the token's
   * final value (never `var()`). Static-schema / dynamic-values pattern (R-11 §5); required
   * for smoothly animatable theme swaps.
   */
  emitProperty?: 'none' | 'color' | undefined;
  /**
   * Color-scheme emission strategy for light/dark themes:
   * - `'selector'` (default) — emit explicit `[themeAttribute="..."]` override blocks;
   * - `'light-dark'` — emit CSS Color 5 `light-dark(<light>, <dark>)` in `:root` for shared literal color tokens;
   * - `'hybrid'` — emit `light-dark(...)` in `:root` AND keep `[themeAttribute="..."]` selector blocks.
   */
  colorSchemeStrategy?: 'selector' | 'light-dark' | 'hybrid' | undefined;
  /** Leading banner comment; `false` omits it. Default `'/* generated by @themeply/core *​/'`. */
  banner?: string | false | undefined;
}
/**
 * Checks whether a CSS color value is computationally independent for `@property` `initial-value`
 * (CSS Properties & Values API Level 1): rejects `var()`, `light-dark()`, `currentColor` anywhere
 * in the expression, CSS-wide keywords, and CSS Color 4 system colors.
 */
declare function isComputationallyIndependentColor(value: string): boolean;
/**
 * Serializes a {@link ResolvedTheme} into deterministic static CSS: an optional `@layer`
 * wrapper, the base `:root` block (`color-scheme` + variables + legacy aliases), one
 * `[data-theme="…"]` block per theme patch, and optional top-level `@custom-media` /
 * `@property` at-rules. The same resolved theme always produces byte-for-byte identical
 * output. The function performs no naming and no reference resolution — it reads names and
 * values verbatim from the resolved theme (P-D14).
 *
 * @param resolved output of `resolveTheme`
 * @param opts layer/selector/attribute names and at-rule toggles
 * @example
 * ```ts
 * const css = serializeThemeCss(resolved, { layer: 'themeply.tokens' })
 * // "@layer themeply.tokens { :root { color-scheme: light; --color-bg-page: … } }"
 * ```
 */
declare function serializeThemeCss(resolved: ResolvedTheme, opts?: SerializeCssOptions): string;
//#endregion
export { SerializeCssOptions, isComputationallyIndependentColor, serializeThemeCss };
```

### File `dist/types.d.ts`

```dts
//#region src/types.d.ts
/**
 * Модель типов Themeply (P1.1): branded Token, well-known sys-группы, выход резолвера.
 */
/**
 * Realm-safe branding symbol (shared across Vitest/jiti/CJS-ESM realms, still excluded
 * from public package entrypoints so structural literals cannot spoof Token).
 */
declare const TOKEN_BRAND: unique symbol;
/** Автокомплит известных значений без запрета произвольных строк. */
type AutoComplete<T extends string> = T | (string & {});
/** 10 типов ядра v1 (подмножество DTCG-13 + собственный composite 'text'). */
type TokenType = 'color' | 'dimension' | 'number' | 'fontFamily' | 'fontWeight' | 'duration' | 'cubicBezier' | 'shadow' | 'gradient' | 'text';
/** Composite text-токен: пара значений для double-dash companion (R-11 §3). */
interface TextStyleValue {
  /** font-size, строка с единицами: '1.5rem' */
  size: string;
  /** line-height: unitless-число или строка */
  lineHeight?: number | string | undefined;
}
type TokenLeafInput = string | number | TextStyleValue | Token;
interface TokenTreeInput {
  [key: string]: TokenLeafInput | TokenTreeInput;
}
/** Recursive token group constraint preserving leaf types across arbitrary nesting depth. */
type TokenGroupInput<Leaf extends TokenLeafInput> = {
  [key: string]: Leaf | TokenGroupInput<Leaf>;
};
/** Exact structural match for `TextStyleValue`: objects with extra keys (e.g. `{ size, radius }`) are nested groups. */
type IsExactTextStyle<V> = V extends TextStyleValue ? Exclude<keyof V, 'size' | 'lineHeight'> extends never ? true : false : false;
/** Type-level mirror of runtime `isLeaf`: primitives, branded `Token`, or exact `TextStyleValue`. */
type IsTokenLeaf<V> = V extends string | number | Token ? true : IsExactTextStyle<V>;
/** Лист после defineTokens/defineTheme. Иммутабелен (Object.freeze — P1.2). */
interface Token<TType extends TokenType = TokenType> {
  readonly [TOKEN_BRAND]: true;
  readonly type: TType;
  /** Полный путь от группы: ['color','forest','600'] */
  readonly path: readonly string[];
  /** Авторское значение; Token — если это ссылка на другой токен. */
  readonly value: string | number | TextStyleValue | Token;
}
/** Type guard: отличает Token от структурно похожего объекта по наличию бренд-символа. */
declare function isToken(v: unknown): v is Token;
/**
 * Type-level mirror of the runtime group → {@link TokenType} table (`GROUP_TYPE_MAP` in
 * `define.ts`, kept in sync by a `satisfies` check there).
 */
interface WellKnownGroupTypes {
  color: 'color';
  space: 'dimension';
  radius: 'dimension';
  text: 'text';
  font: 'fontFamily';
  fontWeight: 'fontWeight';
  tracking: 'dimension';
  leading: 'number';
  shadow: 'shadow';
  gradient: 'gradient';
  z: 'number';
  ease: 'cubicBezier';
  duration: 'duration';
  breakpoint: 'dimension';
}
/**
 * Token type a group forces on its leaves, or `undefined` when the group is not well-known.
 */
type GroupTokenType<G extends string> = string extends G ? TokenType : G extends keyof WellKnownGroupTypes ? WellKnownGroupTypes[G] : undefined;
/**
 * Static counterpart of the runtime value heuristic for groups outside the table.
 */
type InferLeafTokenType<V> = V extends Token<infer R> ? R : IsExactTextStyle<V> extends true ? 'text' : V extends number ? 'number' : TokenType;
/**
 * Дерево после оборачивания листьев. `TType` — тип, навязанный группой (well-known группа);
 * `undefined` — выводить тип каждого листа по значению.
 */
type Tokenized<T, TType extends TokenType | undefined = undefined> = { readonly [K in keyof T]: IsTokenLeaf<T[K]> extends true ? Token<TType extends TokenType ? TType : InferLeafTokenType<T[K]>> : Tokenized<T[K], TType> };
/** A wrapped sys tree: every root group is {@link Tokenized} with its group's token type. */
type TokenizedSys<TSys> = { readonly [G in keyof TSys]: Tokenized<TSys[G], G extends string ? GroupTokenType<G> : undefined> };
/** Well-known sys-группы (master §4.2). Каждая опциональна; поддерживает вложенные подгруппы. */
interface WellKnownSys {
  color?: TokenTreeInput;
  space?: TokenGroupInput<string | Token>;
  radius?: TokenGroupInput<string | Token>;
  text?: TokenGroupInput<TextStyleValue | Token>;
  font?: TokenGroupInput<string | Token>;
  fontWeight?: TokenGroupInput<number | string | Token>;
  tracking?: TokenGroupInput<string | Token>;
  leading?: TokenGroupInput<number | string | Token>;
  shadow?: TokenGroupInput<string | Token>;
  gradient?: TokenGroupInput<string | Token>;
  z?: TokenGroupInput<number | Token>;
  ease?: TokenGroupInput<string | Token>;
  duration?: TokenGroupInput<string | Token>;
  breakpoint?: TokenGroupInput<string | Token>;
}
type SysTreeInput = WellKnownSys & {
  [group: string]: TokenTreeInput | undefined;
};
/** Глубокий частичный патч sys-дерева (тема/тенант). Ключи ⊆ базового дерева. */
type SysPatch<T> = { [K in keyof T]?: IsTokenLeaf<NonNullable<T[K]>> extends true ? TokenLeafInput : string extends keyof NonNullable<T[K]> ? TokenTreeInput : SysPatch<NonNullable<T[K]>> };
/** Определение темы (выход defineTheme — P1.2). */
interface ThemeDefinition<TSys extends SysTreeInput = SysTreeInput, TTheme extends string = string> {
  readonly sys: TokenizedSys<TSys>;
  readonly themes: Readonly<Record<TTheme, SysPatch<TSys>>>;
  readonly schemes: Readonly<Record<string, 'light' | 'dark'>>;
}
/** Брендированная var()-ссылка. */
type CssVarRef = `var(--${string})`;
type CssVarName = `--${string}`;
interface ResolvedToken {
  readonly path: readonly string[];
  readonly varName: CssVarName;
  readonly type: TokenType;
  /** Финальное CSS-значение (цепочки ссылок схлопнуты). */
  readonly value: string;
  /** varName непосредственной цели ссылки — для var-chain эмита (P-D13). */
  readonly ref?: CssVarName | undefined;
}
interface ResolvedTheme<TTheme extends string = string> {
  readonly tokens: readonly ResolvedToken[];
  readonly themes: Readonly<Record<TTheme, readonly ResolvedToken[]>>;
  readonly aliases: ReadonlyArray<{
    alias: CssVarName;
    target: CssVarName;
  }>;
  readonly breakpoints: Readonly<Record<string, {
    value: string;
    px: number | null;
  }>>;
  /** Плоский словарь базы varName→value — вход applier'а и адаптеров. */
  readonly vars: Readonly<Record<string, string>>;
  readonly schemes: Readonly<Record<string, 'light' | 'dark'>>;
  /** Direct CSS-variable dependents per target variable in deterministic order. */
  readonly dependents?: Readonly<Record<CssVarName, readonly CssVarName[]>> | undefined;
}
//#endregion
export { AutoComplete, CssVarName, CssVarRef, GroupTokenType, InferLeafTokenType, IsExactTextStyle, IsTokenLeaf, ResolvedTheme, ResolvedToken, SysPatch, SysTreeInput, TOKEN_BRAND, TextStyleValue, ThemeDefinition, Token, TokenGroupInput, TokenLeafInput, TokenTreeInput, TokenType, Tokenized, TokenizedSys, WellKnownGroupTypes, WellKnownSys, isToken };
```

## Export `./compiler`

<!-- types: ./dist/public/compiler.d.ts -->

### File `dist/public/compiler.d.ts`

```dts
import { CssVarName, ResolvedTheme, ResolvedToken, ThemeDefinition } from "../types.js";
import { DIAGNOSTIC_SCHEMA_VERSION, Diagnostic, DiagnosticFormat, DiagnosticFormatter, DiagnosticProvenance, DiagnosticReport, DiagnosticSeverity, RelatedLocation, SourceLocation } from "../diagnostics/types.js";
import { IrDocument, IrMetadata, IrPath, IrSource, IrToken, IrValue, canonicalId } from "../model/ir.js";
import { GRAPH_MAX_DEPTH, GraphEdge, GraphEdgeKind, GraphIssue, IrGraph, buildGraph, compareCanonicalId, comparePath, graphHasBlockingIssue } from "../graph/build.js";
import { AliasRule, AliasesOption, legacyV0Alias } from "../aliases/legacy-v0.js";
import { ResolveOptions, resolveTheme } from "../resolve.js";
import { SerializeCssOptions, isComputationallyIndependentColor, serializeThemeCss } from "../serialize.js";
import { COMPILER_STAGES, COMPILER_VERSION, CompileResult, Compiler, CompilerContext, CompilerExtension, CompilerOptions, CompilerStage, DeclaredExtension, ExtensionCapability, FormatInput } from "../pipeline/types.js";
import { ContractContrastPairSpec, ContractTokenRule, StandardSchemaV1, ThemeContract, ThemeContractSpec, createContractValidatorExtension, defineContract, validateThemeContract } from "../contract.js";
import { AxesThemeConfig, AxesThemeDefinition, AxisBinding, CompoundVariant, ResolvedAxesTheme, ResolvedAxisContext, ResolvedCompoundVariant, SerializeAxesCssOptions, ThemeAxisConfig, defineAxesTheme, resolveAxesTheme, serializeAxesCss } from "../axes.js";
import { THEMEPLY_ERROR_CODES, ThemeplyError, ThemeplyErrorCode, ThemeplyErrorOptions } from "../errors.js";
import { DIAGNOSTIC_CODES } from "../diagnostics/catalog.js";
import { aggregateDiagnostics } from "../diagnostics/aggregate.js";
import { formatDiagnostics } from "../diagnostics/format.js";
import { diagnosticFromDtcg, diagnosticFromGraphIssue, diagnosticFromThemeplyError, diagnosticFromUnknown, diagnosticsFromGraphIssues } from "../diagnostics/from-legacy.js";
import { normalizeDsl } from "../authoring/normalize-dsl.js";
import { compileTheme, createCompiler } from "../pipeline/compile.js";
import { buildFingerprint } from "../pipeline/fingerprint.js";
import { builtinExtensions } from "../pipeline/extensions.js";
import { assertSafeAttributeValue, assertSafeBanner, assertSafeBreakpointName, assertSafeColorScheme, assertSafeCustomMediaPrefix, assertSafeCustomPropertyName, assertSafeDeclarationValue, assertSafeLayerName, assertSafeSelector, assertSafeThemeAttribute } from "../css-safety.js";
export { type AliasRule, type AliasesOption, type AxesThemeConfig, type AxesThemeDefinition, type AxisBinding, COMPILER_STAGES, COMPILER_VERSION, type CompileResult, type Compiler, type CompilerContext, type CompilerExtension, type CompilerOptions, type CompilerStage, type CompoundVariant, type ContractContrastPairSpec, type ContractTokenRule, type CssVarName, DIAGNOSTIC_CODES, DIAGNOSTIC_SCHEMA_VERSION, type DeclaredExtension, type Diagnostic, type DiagnosticFormat, type DiagnosticFormatter, type DiagnosticProvenance, type DiagnosticReport, type DiagnosticSeverity, type ExtensionCapability, type FormatInput, GRAPH_MAX_DEPTH, type GraphEdge, type GraphEdgeKind, type GraphIssue, type IrDocument, type IrGraph, type IrMetadata, type IrPath, type IrSource, type IrToken, type IrValue, type RelatedLocation, type ResolveOptions, type ResolvedAxesTheme, type ResolvedAxisContext, type ResolvedCompoundVariant, type ResolvedTheme, type ResolvedToken, type SerializeAxesCssOptions, type SerializeCssOptions, type SourceLocation, type StandardSchemaV1, THEMEPLY_ERROR_CODES, type ThemeAxisConfig, type ThemeContract, type ThemeContractSpec, type ThemeDefinition, ThemeplyError, type ThemeplyErrorCode, type ThemeplyErrorOptions, aggregateDiagnostics, assertSafeAttributeValue, assertSafeBanner, assertSafeBreakpointName, assertSafeColorScheme, assertSafeCustomMediaPrefix, assertSafeCustomPropertyName, assertSafeDeclarationValue, assertSafeLayerName, assertSafeSelector, assertSafeThemeAttribute, buildFingerprint, buildGraph, builtinExtensions, canonicalId, compareCanonicalId, comparePath, compileTheme, createCompiler, createContractValidatorExtension, defineAxesTheme, defineContract, diagnosticFromDtcg, diagnosticFromGraphIssue, diagnosticFromThemeplyError, diagnosticFromUnknown, diagnosticsFromGraphIssues, formatDiagnostics, graphHasBlockingIssue, isComputationallyIndependentColor, legacyV0Alias, normalizeDsl, resolveAxesTheme, resolveTheme, serializeAxesCss, serializeThemeCss, validateThemeContract };
```

### File `dist/aliases/legacy-v0.d.ts`

```dts
import { CssVarName } from "../types.js";

//#region src/aliases/legacy-v0.d.ts
/**
 * Возвращает легаси-имя переменной для канонического пути или null (алиас не нужен).
 *
 * Правила v0 (R-01 §Naming):
 *  - `color.<роль…>` → семантика без префикса 'color-': `['color','bg','page']` → `--bg-page`,
 *    `['color','primary']` → `--primary`;
 *  - `text.<s>` → `--size-<донорский kebab>`: `['text','2xl']` → `--size-2-xl` (донорские стили
 *    ссылаются на `--size-2-xl`; финальная сверка формы — P5 по diff переменных);
 *  - `space.*` / `radius.*` / `z.*` → null: донорское имя (`--spacing-*`/`--radius-*`/`--z-*`)
 *    уже совпадает с каноническим, отдельный алиас не нужен;
 *  - остальные группы → null.
 */
declare function legacyV0Alias(path: readonly string[]): CssVarName | null;
/** Функция-правило легаси-моста: путь → имя переменной или null. */
type AliasRule = (path: readonly string[]) => CssVarName | null;
/** Опция алиасов резолвера (P1.4): встроенный пресет 'legacy-v0' или своя функция-правило. */
type AliasesOption = 'legacy-v0' | AliasRule;
//#endregion
export { AliasRule, AliasesOption, legacyV0Alias };
```

### File `dist/authoring/normalize-dsl.d.ts`

```dts
import { ThemeDefinition } from "../types.js";
import { IrDocument } from "../model/ir.js";

//#region src/authoring/normalize-dsl.d.ts
/** DSL → IR. `defineTheme` remains the public authoring function (ADR ir-compatibility). */
declare function normalizeDsl(def: ThemeDefinition, file?: string): IrDocument;
//#endregion
export { normalizeDsl };
```

### File `dist/axes.d.ts`

```dts
import { CssVarName, ResolvedTheme, ResolvedToken, SysPatch, SysTreeInput, ThemeDefinition, TokenTreeInput } from "./types.js";
import { ResolveOptions } from "./resolve.js";
import { SerializeCssOptions } from "./serialize.js";

//#region src/axes.d.ts
type AxisBinding = {
  readonly kind: 'attribute';
  readonly attribute: string;
} | {
  readonly kind: 'media';
  readonly queries: Readonly<Record<string, string>>;
} | {
  readonly kind: 'selector';
  readonly selectors: Readonly<Record<string, string>>;
} | {
  readonly kind: 'container';
  readonly name?: string | undefined;
  readonly queries: Readonly<Record<string, string>>;
};
interface ThemeAxisConfig<TSys extends SysTreeInput = SysTreeInput, TContext extends string = string> {
  readonly default: TContext;
  readonly binding?: AxisBinding | undefined;
  readonly schemes?: Partial<Record<TContext, 'light' | 'dark'>> | undefined;
  readonly contexts: Readonly<Record<TContext, SysPatch<TSys> | TokenTreeInput>>;
}
type AxisContextName<TAxis> = TAxis extends {
  readonly contexts: infer C;
} ? keyof C & string : string;
interface CompoundVariant<TSys extends SysTreeInput = SysTreeInput, TAxesMap extends Record<string, ThemeAxisConfig<TSys, string>> = Record<string, ThemeAxisConfig<TSys, string>>> {
  readonly when: Partial<{ readonly [K in keyof TAxesMap]: AxisContextName<TAxesMap[K]> | readonly AxisContextName<TAxesMap[K]>[] }>;
  readonly scheme?: 'light' | 'dark' | undefined;
  readonly patch: SysPatch<TSys> | TokenTreeInput;
}
interface AxesThemeConfig<TSys extends SysTreeInput = SysTreeInput, TAxesMap extends Record<string, ThemeAxisConfig<NoInfer<TSys>, string>> = Record<string, ThemeAxisConfig<NoInfer<TSys>, string>>> {
  readonly base: TSys;
  readonly axes: TAxesMap;
  readonly variants?: readonly CompoundVariant<NoInfer<TSys>, NoInfer<TAxesMap>>[] | undefined;
  readonly baseScheme?: 'light' | 'dark' | undefined;
}
interface AxesThemeDefinition<TSys extends SysTreeInput = SysTreeInput, TAxesMap extends Record<string, ThemeAxisConfig<TSys, string>> = Record<string, ThemeAxisConfig<TSys, string>>> {
  readonly baseDefinition: ThemeDefinition<TSys, string>;
  readonly axisOrder: readonly (keyof TAxesMap & string)[];
  readonly axes: TAxesMap;
  readonly variants: readonly CompoundVariant<TSys, TAxesMap>[];
}
interface ResolvedAxisContext {
  readonly axis: string;
  readonly context: string;
  readonly scheme?: 'light' | 'dark' | undefined;
  readonly tokens: readonly ResolvedToken[];
}
interface ResolvedCompoundVariant {
  readonly when: Readonly<Record<string, readonly string[]>>;
  readonly scheme?: 'light' | 'dark' | undefined;
  readonly tokens: readonly ResolvedToken[];
}
interface ResolvedAxesTheme {
  readonly base: ResolvedTheme<string>;
  readonly axisOrder: readonly string[];
  readonly bindings: Readonly<Record<string, AxisBinding>>;
  readonly defaults: Readonly<Record<string, string>>;
  readonly contexts: readonly ResolvedAxisContext[];
  readonly variants: readonly ResolvedCompoundVariant[];
}
interface SerializeAxesCssOptions extends Omit<SerializeCssOptions, 'themeAttribute'> {
  /** Generate descendant selectors for compound attribute rules (`[a][b], [a] [b], [b] [a]`). */
  readonly nestedScopes?: boolean | undefined;
}
/**
 * Defines a validated multi-axis theme with orthogonal axes (`mode`, `brand`, `density`, etc.)
 * and deterministic compound variants.
 */
declare function defineAxesTheme<const TSys extends SysTreeInput, const TAxesMap extends Record<string, ThemeAxisConfig<NoInfer<TSys>, string>>>(config: AxesThemeConfig<TSys, TAxesMap>): AxesThemeDefinition<TSys, TAxesMap>;
/**
 * Resolves a multi-axis theme definition without Cartesian explosion, validating DAGs across
 * all axes and compound variants.
 */
declare function resolveAxesTheme<TSys extends SysTreeInput = SysTreeInput, TAxesMap extends Record<string, ThemeAxisConfig<TSys, string>> = Record<string, ThemeAxisConfig<TSys, string>>>(def: AxesThemeDefinition<TSys, TAxesMap>, opts?: ResolveOptions): ResolvedAxesTheme;
/**
 * Serializes a {@link ResolvedAxesTheme} into deterministic CSS respecting axis bindings,
 * `@layer` wrapping, media/container queries, and compound variant specificity ordering.
 */
declare function serializeAxesCss(resolved: ResolvedAxesTheme, opts?: SerializeAxesCssOptions): string;
//#endregion
export { AxesThemeConfig, AxesThemeDefinition, AxisBinding, AxisContextName, CompoundVariant, ResolvedAxesTheme, ResolvedAxisContext, ResolvedCompoundVariant, SerializeAxesCssOptions, ThemeAxisConfig, defineAxesTheme, resolveAxesTheme, serializeAxesCss };
```

### File `dist/contract.d.ts`

```dts
import { ResolvedTheme, TokenType } from "./types.js";
import { Diagnostic } from "./diagnostics/types.js";
import { CompilerExtension } from "./pipeline/types.js";

//#region src/contract.d.ts
/** Structural Standard Schema v1 interface compatible with Zod, Valibot, ArkType, etc. */
interface StandardSchemaV1<Input = unknown, Output = Input> {
  readonly '~standard': {
    readonly version: 1;
    readonly vendor: string;
    readonly validate: (value: unknown) => {
      readonly value: Output;
      readonly issues?: undefined;
    } | {
      readonly issues: readonly {
        readonly message: string;
        readonly path?: readonly (PropertyKey | {
          readonly key: PropertyKey;
        })[] | undefined;
      }[];
    } | Promise<unknown>;
    readonly types?: {
      readonly input: Input;
      readonly output: Output;
    } | undefined;
  };
}
interface ContractTokenRule {
  readonly type: TokenType;
  readonly required?: boolean | undefined;
  readonly schema?: StandardSchemaV1 | undefined;
  readonly description?: string | undefined;
}
interface ContractContrastPairSpec {
  readonly fg: string;
  readonly bg: string;
  readonly usage: 'body' | 'text' | 'large' | 'non-text';
}
interface ThemeContractSpec {
  readonly name?: string | undefined;
  readonly tokens: Readonly<Record<string, ContractTokenRule>>;
  readonly contrastPairs?: readonly ContractContrastPairSpec[] | undefined;
}
interface ThemeContract {
  readonly name?: string | undefined;
  readonly tokens: Readonly<Record<string, ContractTokenRule>>;
  readonly contrastPairs: readonly ContractContrastPairSpec[];
}
/**
 * Defines an immutable theme schema contract specifying required token paths, types, optional
 * Standard Schema v1 validators, and semantic contrast pairs.
 */
declare function defineContract(spec: ThemeContractSpec): ThemeContract;
/**
 * Validates a {@link ResolvedTheme} against a {@link ThemeContract}, returning structured
 * diagnostics (never mutating `resolved` or `contract`).
 */
declare function validateThemeContract(contract: ThemeContract, resolved: ResolvedTheme): readonly Diagnostic[];
/**
 * Wraps a {@link ThemeContract} as a deterministic `validate-output` {@link CompilerExtension}.
 */
declare function createContractValidatorExtension(contract: ThemeContract): CompilerExtension;
//#endregion
export { ContractContrastPairSpec, ContractTokenRule, StandardSchemaV1, ThemeContract, ThemeContractSpec, createContractValidatorExtension, defineContract, validateThemeContract };
```

### File `dist/css-safety.d.ts`

```dts
//#region src/css-safety.d.ts
/** Throws `UNSAFE_CSS_TOKEN` unless `name` is a well-formed custom property name. */
declare function assertSafeCustomPropertyName(name: string, label: string): void;
/**
 * Throws `UNSAFE_CSS_TOKEN` if `value` could escape its declaration: a top-level `;`, any `{`/`}`
 * outside a string, a comment opener, unbalanced quotes/brackets, a dangling escape, control
 * characters, or an HTML end-tag opener `</` (the CSS may be inlined into a `<style>` element).
 */
declare function assertSafeDeclarationValue(value: string, label: string): void;
/** Color schemes are interpolated as declaration values, including for JS callers. */
declare function assertSafeColorScheme(value: unknown, label: string): asserts value is 'light' | 'dark';
/**
 * Throws `UNSAFE_CSS_TOKEN` unless `value` can sit inside a double-quoted attribute selector
 * (`[data-theme="…"]`): no `"`, backslash, control characters or the generic structural
 * metacharacters rejected by `assertSafeCssToken`.
 */
declare function assertSafeAttributeValue(value: string, label: string): void;
/** Valid HTML attribute name safe inside `[attr="..."]`. */
declare function assertSafeThemeAttribute(value: string, label?: string): void;
/** Valid CSS custom-media prefix inside `@custom-media --<prefix><name>`. */
declare function assertSafeCustomMediaPrefix(value: string, label?: string): void;
/** Valid CSS custom-ident suffix for `@custom-media --<prefix><name>`. */
declare function assertSafeBreakpointName(value: string, label?: string): void;
/** Valid CSS cascade layer name (`ident(.ident)*`). */
declare function assertSafeLayerName(value: string, label?: string): void;
/** Leading CSS comment banner without early comment close (`*` + `/`) or HTML breakout. */
declare function assertSafeBanner(value: string, label?: string): void;
/** CSS rule selector safe inside `<selector> { ... }` (single line, no rule/statement breakouts). */
declare function assertSafeSelector(value: string, label?: string): void;
//#endregion
export { assertSafeAttributeValue, assertSafeBanner, assertSafeBreakpointName, assertSafeColorScheme, assertSafeCustomMediaPrefix, assertSafeCustomPropertyName, assertSafeDeclarationValue, assertSafeLayerName, assertSafeSelector, assertSafeThemeAttribute };
```

### File `dist/diagnostics/aggregate.d.ts`

```dts
import { Diagnostic } from "./types.js";

//#region src/diagnostics/aggregate.d.ts
/**
 * Canonicalize a list for consumers. Input order is preserved: formatters must not
 * re-sort. Each item is redacted/frozen so a later pretty/json pass cannot leak payload
 * or mutate severity.
 */
declare function aggregateDiagnostics(diagnostics: readonly Diagnostic[]): readonly Diagnostic[];
//#endregion
export { aggregateDiagnostics };
```

### File `dist/diagnostics/catalog.d.ts`

```dts
//#region src/diagnostics/catalog.d.ts
/**
 * Known diagnostic codes. Evolution is additive: unknown codes stay opaque strings
 * and must round-trip. Removing or renaming a published code is a breaking change.
 */
declare const DIAGNOSTIC_CODES: readonly ["THEMEPLY_REF_CYCLE", "THEMEPLY_REF_NOT_FOUND", "THEMEPLY_REF_DEPTH", "THEMEPLY_NAME_COLLISION", "THEMEPLY_BAD_VALUE", "THEMEPLY_DTCG_PARSE", "THEMEPLY_DTCG_UNKNOWN_TYPE", "THEMEPLY_DTCG_UNSUPPORTED_REF", "THEMEPLY_DTCG_UNSUPPORTED_ROOT", "THEMEPLY_DTCG_UNSUPPORTED_EXTENDS", "THEMEPLY_DTCG_EXTENSIONS_NOT_CARRIED", "THEMEPLY_DTCG_LOSSY_IMPORT", "THEMEPLY_DTCG_UNRESOLVED_ALIAS", "THEMEPLY_DTCG_EMPTY_IMPORT", "THEMEPLY_DTCG_UNRECOGNIZED_VALUE", "THEMEPLY_DTCG_COMPOSITE_UNSUPPORTED", "THEMEPLY_DTCG_TYPOGRAPHY_PARTIAL", "THEMEPLY_DTCG_UNSAFE_KEY", "THEMEPLY_DTCG_UNEXPECTED_NODE", "THEMEPLY_DTCG_BUNDLE_RESOLVER", "THEMEPLY_DTCG_BUNDLE_HEURISTIC", "THEMEPLY_DTCG_THEME_UNKNOWN_PATH", "THEMEPLY_DTCG_EXPORT_UNREPRESENTABLE", "THEMEPLY_DTCG_EXPORT_TEXT_DEGRADED", "THEMEPLY_DTCG_NAME_COLLISION", "THEMEPLY_UNSAFE_PATH", "THEMEPLY_UNSAFE_CSS_TOKEN", "THEMEPLY_BAD_COLOR", "THEMEPLY_PATCH_UNSAFE_VALUE", "THEMEPLY_PATCH_LIMIT", "THEMEPLY_PATCH_POLICY", "THEMEPLY_PATCH_UNICODE", "THEMEPLY_PATCH_CYCLE", "THEMEPLY_PATCH_PARSE", "THEMEPLY_CONTRAST_WCAG_AA", "THEMEPLY_CONTRAST_WCAG_INDETERMINATE", "THEMEPLY_CONTRAST_APCA_ADVISORY", "THEMEPLY_CONTRAST_BAD_COLOR", "THEMEPLY_CHECK_COVERAGE", "THEMEPLY_CHECK_HARDCODE", "THEMEPLY_SYS_LITERAL_FORBIDDEN", "THEMEPLY_COMPONENT_USES_PRIMITIVE", "THEMEPLY_INTERNAL", "THEMEPLY_EXTENSION_COLLISION", "THEMEPLY_EXTENSION_CACHE", "THEMEPLY_EXTENSION_ASYNC", "THEMEPLY_VALIDATION_FAILED", "THEMEPLY_QUERY_UNKNOWN_TOKEN", "THEMEPLY_QUERY_GRAPH_TRUNCATED"];
//#endregion
export { DIAGNOSTIC_CODES };
```

### File `dist/diagnostics/format.d.ts`

```dts
import { Diagnostic, DiagnosticFormat } from "./types.js";

//#region src/diagnostics/format.d.ts
/** Render diagnostics. Never changes severity or ordering of the input list. */
declare function formatDiagnostics(diagnostics: readonly Diagnostic[], format?: DiagnosticFormat): string;
//#endregion
export { formatDiagnostics };
```

### File `dist/diagnostics/from-legacy.d.ts`

```dts
import { Diagnostic, DiagnosticProvenance } from "./types.js";
import { GraphIssue } from "../graph/build.js";
import { DTCGDiagnostic } from "../dtcg/diagnostics.js";
import { ThemeplyError } from "../errors.js";

//#region src/diagnostics/from-legacy.d.ts
declare function diagnosticFromThemeplyError(error: ThemeplyError, extras?: {
  readonly provenance?: DiagnosticProvenance;
  readonly source?: Diagnostic['source'];
}): Diagnostic;
declare function diagnosticFromDtcg(diagnostic: DTCGDiagnostic, extras?: {
  readonly provenance?: DiagnosticProvenance;
  readonly source?: Diagnostic['source'];
}): Diagnostic;
declare function diagnosticFromGraphIssue(issue: GraphIssue): Diagnostic;
declare function diagnosticsFromGraphIssues(issues: readonly GraphIssue[]): readonly Diagnostic[];
declare function diagnosticFromUnknown(error: unknown, extras?: {
  readonly provenance?: DiagnosticProvenance;
  readonly source?: Diagnostic['source'];
}): Diagnostic;
//#endregion
export { diagnosticFromDtcg, diagnosticFromGraphIssue, diagnosticFromThemeplyError, diagnosticFromUnknown, diagnosticsFromGraphIssues };
```

### File `dist/diagnostics/types.d.ts`

```dts
//#region src/diagnostics/types.d.ts
/**
 * Structured compiler diagnostic (P1.4). Serializable, framework-free.
 * Machines consume `code` and fields; formatters must not change severity or order.
 */
declare const DIAGNOSTIC_SCHEMA_VERSION: 1;
type DiagnosticSeverity = 'error' | 'warning' | 'info';
type DiagnosticFormat = 'pretty' | 'plain' | 'json' | 'github';
type DiagnosticStage = 'authoring' | 'dtcg' | 'graph' | 'normalize' | 'validate' | 'resolve' | 'transform' | 'validate-output' | 'emit' | 'serialize' | 'tenant' | 'check' | 'adapter';
interface SourceLocation {
  readonly file?: string;
  readonly line?: number;
  readonly column?: number;
  readonly jsonPointer?: string;
}
interface RelatedLocation {
  readonly message?: string;
  readonly path?: readonly string[];
  readonly source?: SourceLocation;
}
interface DiagnosticProvenance {
  readonly stage?: DiagnosticStage;
  readonly producer?: string;
}
interface Diagnostic {
  readonly code: string;
  readonly severity: DiagnosticSeverity;
  readonly message: string;
  readonly path?: readonly string[];
  readonly source?: SourceLocation;
  readonly related?: readonly RelatedLocation[];
  readonly hint?: string;
  readonly documentation?: string;
  readonly provenance?: DiagnosticProvenance;
}
interface DiagnosticFormatter {
  readonly format: DiagnosticFormat;
  render(diagnostics: readonly Diagnostic[]): string;
}
interface DiagnosticReport {
  readonly schemaVersion: typeof DIAGNOSTIC_SCHEMA_VERSION;
  readonly diagnostics: readonly Diagnostic[];
}
//#endregion
export { DIAGNOSTIC_SCHEMA_VERSION, Diagnostic, DiagnosticFormat, DiagnosticFormatter, DiagnosticProvenance, DiagnosticReport, DiagnosticSeverity, DiagnosticStage, RelatedLocation, SourceLocation };
```

### File `dist/dtcg/diagnostics.d.ts`

```dts
//#region src/dtcg/diagnostics.d.ts
/**
 * Structured DTCG interchange diagnostics (P0.1).
 * Emitters record explicit codes directly without regex message scraping.
 */
type DTCGDiagnosticSeverity = 'error' | 'warning' | 'info';
type DTCGDiagnosticCode = 'THEMEPLY_DTCG_UNKNOWN_TYPE' | 'THEMEPLY_DTCG_UNSUPPORTED_REF' | 'THEMEPLY_DTCG_UNSUPPORTED_ROOT' | 'THEMEPLY_DTCG_UNSUPPORTED_EXTENDS' | 'THEMEPLY_DTCG_EXTENSIONS_NOT_CARRIED' | 'THEMEPLY_DTCG_LOSSY_IMPORT' | 'THEMEPLY_DTCG_UNRESOLVED_ALIAS' | 'THEMEPLY_DTCG_EMPTY_IMPORT' | 'THEMEPLY_DTCG_UNRECOGNIZED_VALUE' | 'THEMEPLY_DTCG_COMPOSITE_UNSUPPORTED' | 'THEMEPLY_DTCG_TYPOGRAPHY_PARTIAL' | 'THEMEPLY_DTCG_UNSAFE_KEY' | 'THEMEPLY_DTCG_UNEXPECTED_NODE' | 'THEMEPLY_DTCG_BUNDLE_RESOLVER' | 'THEMEPLY_DTCG_BUNDLE_HEURISTIC' | 'THEMEPLY_DTCG_THEME_UNKNOWN_PATH' | 'THEMEPLY_DTCG_EXPORT_UNREPRESENTABLE' | 'THEMEPLY_DTCG_EXPORT_TEXT_DEGRADED';
interface DTCGDiagnostic {
  readonly code: DTCGDiagnosticCode;
  readonly severity: DTCGDiagnosticSeverity;
  readonly message: string;
  readonly path?: readonly string[];
}
//#endregion
export { DTCGDiagnostic, DTCGDiagnosticCode, DTCGDiagnosticSeverity };
```

### File `dist/errors.d.ts`

```dts
import { Diagnostic } from "./diagnostics/types.js";

//#region src/errors.d.ts
/** Коды ошибок ядра Themeply (P1.1) — расширяются по мере реализации P1.2–P1.7. */
declare const THEMEPLY_ERROR_CODES: readonly ["CYCLE", "UNKNOWN_PATH", "BAD_VALUE", "NAME_COLLISION", "DTCG_PARSE", "UNSAFE_PATH", "UNSAFE_CSS_TOKEN", "BAD_COLOR", "DTCG_NAME_COLLISION", "DTCG_LOSSY_IMPORT", "UNSUPPORTED_TENANT_TYPE", "PATCH_LIMIT", "PATCH_POLICY", "PATCH_UNICODE", "PATCH_CYCLE", "EXTENSION_COLLISION", "EXTENSION_CACHE", "EXTENSION_ASYNC", "VALIDATION_FAILED"];
type ThemeplyErrorCode = (typeof THEMEPLY_ERROR_CODES)[number];
interface ThemeplyErrorOptions {
  readonly path?: readonly string[] | undefined;
  readonly hint?: string | undefined;
  readonly cause?: unknown | undefined;
  readonly diagnostics?: readonly Diagnostic[] | undefined;
}
/** Единая ошибка пакета: код + сообщение (публичная поверхность — сообщение на английском). */
declare class ThemeplyError extends Error {
  readonly code: ThemeplyErrorCode;
  readonly path?: readonly string[];
  readonly hint?: string;
  readonly diagnostics?: readonly Diagnostic[];
  constructor(code: ThemeplyErrorCode, message: string, options?: ThemeplyErrorOptions);
}
//#endregion
export { THEMEPLY_ERROR_CODES, ThemeplyError, ThemeplyErrorCode, ThemeplyErrorOptions };
```

### File `dist/graph/build.d.ts`

```dts
import { IrDocument, IrPath, IrToken } from "../model/ir.js";

//#region src/graph/build.d.ts
/** Alias depth bound: a chain longer than this is treated as a policy failure, not a hang. */
declare const GRAPH_MAX_DEPTH = 256;
type GraphEdgeKind = 'alias';
interface GraphEdge {
  readonly from: string;
  readonly to: string;
  readonly kind: GraphEdgeKind;
}
type GraphIssue = {
  readonly code: 'CYCLE';
  readonly nodes: readonly string[];
  readonly paths: readonly IrPath[];
} | {
  readonly code: 'MISSING_REF';
  readonly from: string;
  readonly ref: IrPath;
} | {
  readonly code: 'DEPTH';
  readonly from: string;
  readonly depth: number;
};
interface IrGraph {
  readonly nodes: ReadonlyMap<string, IrToken>;
  readonly edges: readonly GraphEdge[];
  readonly adjacency: ReadonlyMap<string, readonly string[]>;
  readonly issues: readonly GraphIssue[];
  /** Canonical ids in deterministic topological order (identity tie-break). */
  readonly order: readonly string[];
}
declare function compareCanonicalId(a: string, b: string): number;
declare function comparePath(a: IrPath, b: IrPath): number;
/**
 * Build canonical base graph and aggregate scoped issues across base and theme overlays.
 */
declare function buildGraph(doc: IrDocument): IrGraph;
declare function graphHasBlockingIssue(graph: IrGraph): boolean;
//#endregion
export { GRAPH_MAX_DEPTH, GraphEdge, GraphEdgeKind, GraphIssue, IrGraph, buildGraph, compareCanonicalId, comparePath, graphHasBlockingIssue };
```

### File `dist/model/ir.d.ts`

```dts
import { TextStyleValue, TokenType } from "../types.js";

//#region src/model/ir.d.ts
/** Canonical token identity: JSON.stringify of the path tuple (ADR ir-identity). */
type IrPath = readonly string[];
declare function canonicalId(path: IrPath): string;
interface IrSource {
  readonly kind: 'dsl' | 'dtcg';
  readonly file?: string | undefined;
  readonly pointer?: string | undefined;
}
interface IrMetadata {
  readonly description?: string | undefined;
  readonly deprecated?: boolean | string | undefined;
  readonly extensions?: Readonly<Record<string, unknown>> | undefined;
}
type IrValue = {
  readonly kind: 'literal';
  readonly type: TokenType;
  readonly value: string | number;
} | {
  readonly kind: 'composite';
  readonly type: 'text';
  readonly value: Readonly<TextStyleValue>;
} | {
  readonly kind: 'alias';
  readonly ref: IrPath;
};
interface IrToken {
  readonly id: string;
  readonly path: IrPath;
  readonly type: TokenType;
  readonly value: IrValue;
  readonly source: IrSource;
  readonly metadata: IrMetadata;
}
interface IrDocument {
  readonly tokens: readonly IrToken[];
  /** Canonical ids that belong to `ThemeDefinition.sys` (palette-only refs are omitted). */
  readonly sysIds: readonly string[];
  readonly themes: Readonly<Record<string, readonly IrToken[]>>;
  /** Per-theme ref-only targets referenced by theme patches (scoped per theme, never emitted in :root). */
  readonly themeRefs?: Readonly<Record<string, readonly IrToken[]>> | undefined;
  readonly schemes: Readonly<Record<string, 'light' | 'dark'>>;
}
//#endregion
export { IrDocument, IrMetadata, IrPath, IrSource, IrToken, IrValue, canonicalId };
```

### File `dist/naming.d.ts`

```dts
import { CssVarName, CssVarRef, Token } from "./types.js";

//#region src/naming.d.ts
/** Опции именования переменных. */
interface NamingOptions {
  /** Префикс после '--': prefix 'to' → '--to-color-primary'. Деф. ''. */
  prefix?: string | undefined;
}
/**
 * Namespace-таблица: группа модели Themeply → CSS-namespace (канон Tailwind v4 + расширения).
 * Данные, не if-каскад — единственный источник соответствия. Проверено по
 * https://tailwindcss.com/docs/theme (namespaces `--color-*`/`--spacing-*`/`--text-*`/
 * `--font-weight-*`/`--tracking-*`/`--leading-*`/`--radius-*`/`--shadow-*`/`--ease-*`/
 * `--breakpoint-*`, 2026-07-08). `gradient`/`z`/`duration` — расширения Themeply (в Tailwind
 * отдельного namespace нет).
 */
declare const NAMESPACE_TABLE: Readonly<Record<string, string>>;
/**
 * Канонический сегмент-трансформер. Правила (Code Guidance P1.3):
 *  1. camelCase → kebab: 'bgBase' → 'bg-base' (граница строчная/цифра → Прописная);
 *  2. буква→цифра — дефис ('size2xl' → 'size-2xl'); цифра→буква — БЕЗ дефиса ('2xl' → '2xl');
 *  3. разделители '.', '_', пробел → '-' ('1.5' → '1-5', дробные spacing-шаги);
 *  4. результат — lowercase; повторные дефисы схлопнуть; ведущие/хвостовые убрать.
 *
 * Форма '2xl' (цифра→буква без дефиса) — прямой канон Tailwind (`--text-2xl`,
 * `--breakpoint-2xl`), а не донорский баг '2-xl' (R-01 §2–3). Донорская форма живёт
 * изолированно в aliases/legacy-v0.ts.
 */
declare function kebabSegment(segment: string): string;
/**
 * Builds the CSS custom-property name for a token path.
 *
 * The first segment is the group name (mapped through {@link NAMESPACE_TABLE}); the rest are
 * kebab-cased and joined. For a `text` composite token this returns the base (font-size) name;
 * use {@link formatTextVarNames} to also get the double-dash line-height companion.
 *
 * @param path full token path `[group, ...keys]`
 * @param opts optional prefix
 */
declare function formatVarName(path: readonly string[], opts?: NamingOptions): CssVarName;
/**
 * Returns a typed `var(--…)` reference for a token — for use in component CSS (P2) and adapters
 * (P4). References the token's base (size) name.
 *
 * @param token the token to reference
 * @param opts optional prefix (must match the prefix used when the theme was resolved)
 */
declare function cssVar(token: Token, opts?: NamingOptions): CssVarRef;
//#endregion
export { NAMESPACE_TABLE, NamingOptions, cssVar, formatVarName, kebabSegment };
```

### File `dist/pipeline/compile.d.ts`

```dts
import { SysTreeInput, ThemeDefinition } from "../types.js";
import { IrDocument } from "../model/ir.js";
import { CompileResult, Compiler, CompilerOptions } from "./types.js";

//#region src/pipeline/compile.d.ts
/**
 * Instance-scoped compiler. Extensions and options are snapshotted at creation time and never
 * leak into another instance. Stage hooks are sync-first explicit functions.
 */
declare function createCompiler(options?: CompilerOptions): Compiler;
declare function compileTheme<TSys extends SysTreeInput = SysTreeInput, TTheme extends string = string>(theme: ThemeDefinition<TSys, TTheme> | IrDocument, options?: CompilerOptions): CompileResult<TTheme>;
//#endregion
export { compileTheme, createCompiler };
```

### File `dist/pipeline/extensions.d.ts`

```dts
import { CompilerExtension } from "./types.js";

//#region src/pipeline/extensions.d.ts
declare function builtinExtensions(): readonly CompilerExtension[];
//#endregion
export { builtinExtensions };
```

### File `dist/pipeline/fingerprint.d.ts`

```dts
import { IrDocument } from "../model/ir.js";
import { CompilerContext } from "./types.js";

//#region src/pipeline/fingerprint.d.ts
declare function buildFingerprint(document: IrDocument, context: CompilerContext): string;
//#endregion
export { buildFingerprint };
```

### File `dist/pipeline/types.d.ts`

```dts
import { ResolvedTheme, SysTreeInput, ThemeDefinition } from "../types.js";
import { Diagnostic } from "../diagnostics/types.js";
import { IrDocument } from "../model/ir.js";
import { NamingOptions } from "../naming.js";
import { ResolveOptions } from "../resolve.js";
import { SerializeCssOptions } from "../serialize.js";

//#region src/pipeline/types.d.ts
/** Compiler version contributing to every fingerprint. Keep in lockstep with package.json. */
declare const COMPILER_VERSION = "0.0.0";
declare const COMPILER_STAGES: readonly ["normalize", "validate", "resolve", "transform", "validate-output", "emit"];
type CompilerStage = (typeof COMPILER_STAGES)[number];
type ExtensionCapability = 'normalizer' | 'validator' | 'transform' | 'format';
/** Formatters receive resolved output only — they cannot re-resolve a theme. */
interface FormatInput {
  readonly resolved: ResolvedTheme;
  readonly options: Readonly<SerializeCssOptions>;
}
interface CompilerExtension {
  readonly name: string;
  readonly version: string;
  readonly apiVersion: 1;
  readonly stage: CompilerStage;
  readonly capability: ExtensionCapability;
  /** Required cache contribution. Empty/missing is rejected. */
  readonly cacheKey: string;
  readonly deterministic: true;
  readonly order?: number | undefined;
  /** Must be omitted or false. Async hooks are rejected (sync-first). */
  readonly async?: boolean | undefined;
  readonly normalize?: ((document: IrDocument) => IrDocument) | undefined;
  readonly validate?: ((input: {
    readonly document: IrDocument;
    readonly resolved?: ResolvedTheme;
  }) => readonly Diagnostic[]) | undefined;
  readonly transform?: ((resolved: ResolvedTheme, document: IrDocument) => ResolvedTheme) | undefined;
  readonly format?: ((input: FormatInput) => string) | undefined;
}
interface CompilerOptions {
  readonly resolve?: ResolveOptions | undefined;
  readonly serialize?: SerializeCssOptions | undefined;
  /**
   * Cache contribution for a custom `resolve.aliases` function.
   * Built-in `'legacy-v0'` needs no extra key.
   */
  readonly aliasesCacheKey?: string | undefined;
  readonly extensions?: readonly CompilerExtension[] | undefined;
}
interface DeclaredExtension {
  readonly name: string;
  readonly version: string;
  readonly apiVersion: 1;
  readonly stage: CompilerStage;
  readonly capability: ExtensionCapability;
  readonly cacheKey: string;
  readonly deterministic: true;
  readonly order: number;
  readonly async: false;
}
interface CompilerContext {
  readonly compilerVersion: typeof COMPILER_VERSION;
  readonly stages: typeof COMPILER_STAGES;
  readonly resolve: Readonly<NamingOptions & Pick<ResolveOptions, 'refLayer'>> & {
    readonly aliases: 'legacy-v0' | 'custom' | undefined;
    readonly aliasesCacheKey?: string | undefined;
  };
  readonly serialize: Readonly<Required<Omit<SerializeCssOptions, 'layer' | 'banner' | 'colorSchemeStrategy'>> & {
    readonly layer: string | false;
    readonly banner: string | false;
    readonly colorSchemeStrategy: 'selector' | 'light-dark' | 'hybrid';
  }>;
  readonly extensions: readonly DeclaredExtension[];
}
interface CompileResult<TTheme extends string = string> {
  readonly document: IrDocument;
  readonly resolved: ResolvedTheme<TTheme>;
  readonly css: string;
  readonly artifacts: Readonly<Record<string, string>>;
  readonly fingerprint: string;
  readonly diagnostics: readonly Diagnostic[];
  readonly context: CompilerContext;
}
interface Compiler {
  readonly context: CompilerContext;
  compile<TSys extends SysTreeInput = SysTreeInput, TTheme extends string = string>(theme: ThemeDefinition<TSys, TTheme> | IrDocument): CompileResult<TTheme>;
}
//#endregion
export { COMPILER_STAGES, COMPILER_VERSION, CompileResult, Compiler, CompilerContext, CompilerExtension, CompilerOptions, CompilerStage, DeclaredExtension, ExtensionCapability, FormatInput };
```

### File `dist/resolve.d.ts`

```dts
import { ResolvedTheme, SysTreeInput, ThemeDefinition } from "./types.js";
import { NamingOptions } from "./naming.js";
import { AliasesOption } from "./aliases/legacy-v0.js";

//#region src/resolve.d.ts
/** Resolver options: naming prefix, legacy aliases, and ref-layer emission strategy. */
interface ResolveOptions extends NamingOptions {
  /** Legacy aliases: `'legacy-v0'` | custom rule function | `undefined` (none). */
  aliases?: AliasesOption | undefined;
  /**
   * Ref-layer emission mode (P-D13):
   *  - `'referenced'` (default) — emit only direct alias targets as CSS vars;
   *  - `'all'` — emit every transitively reachable ref token;
   *  - `'inline'` — inline final resolved values into sys tokens with no ref vars.
   */
  refLayer?: 'referenced' | 'all' | 'inline' | undefined;
}
/**
 * Collapses all Token reference chains of a theme definition, validates values, applies the
 * naming engine once, and returns a deeply frozen {@link ResolvedTheme}.
 */
declare function resolveTheme<TTheme extends string = string>(def: ThemeDefinition<SysTreeInput, TTheme>, opts?: ResolveOptions): ResolvedTheme<TTheme>;
//#endregion
export { ResolveOptions, resolveTheme };
```

### File `dist/serialize.d.ts`

```dts
import { ResolvedTheme } from "./types.js";

//#region src/serialize.d.ts
/** Опции сериализатора. Все значения по умолчанию воспроизводят канон D6/D8/D14. */
interface SerializeCssOptions {
  /** Cascade layer name of the wrapper; `false` disables `@layer`. Default `'themeply.tokens'` (D8). */
  layer?: string | false | undefined;
  /** Selector of the base block. Default `':root'`. */
  selector?: string | undefined;
  /** Attribute driving theme blocks. Default `'data-theme'` (D6). */
  themeAttribute?: string | undefined;
  /**
   * Emit `@custom-media --<prefix><name>` for every breakpoint. Default `true` (D14).
   * NOT Baseline: requires `postcss-custom-media` or Lightning CSS at the consumer (R-11 §4).
   */
  emitCustomMedia?: boolean | undefined;
  /** Prefix of `@custom-media` names. Default `'bp-'`. */
  customMediaPrefix?: string | undefined;
  /** Emit `color-scheme` in `:root` and theme blocks. Default `true` (D6). */
  emitColorScheme?: boolean | undefined;
  /**
   * `@property` registration: `'none'` (default) or `'color'` — registers every base color
   * token with `syntax:"<color>"`, `inherits:true` and `initial-value` set to the token's
   * final value (never `var()`). Static-schema / dynamic-values pattern (R-11 §5); required
   * for smoothly animatable theme swaps.
   */
  emitProperty?: 'none' | 'color' | undefined;
  /**
   * Color-scheme emission strategy for light/dark themes:
   * - `'selector'` (default) — emit explicit `[themeAttribute="..."]` override blocks;
   * - `'light-dark'` — emit CSS Color 5 `light-dark(<light>, <dark>)` in `:root` for shared literal color tokens;
   * - `'hybrid'` — emit `light-dark(...)` in `:root` AND keep `[themeAttribute="..."]` selector blocks.
   */
  colorSchemeStrategy?: 'selector' | 'light-dark' | 'hybrid' | undefined;
  /** Leading banner comment; `false` omits it. Default `'/* generated by @themeply/core *​/'`. */
  banner?: string | false | undefined;
}
/**
 * Checks whether a CSS color value is computationally independent for `@property` `initial-value`
 * (CSS Properties & Values API Level 1): rejects `var()`, `light-dark()`, `currentColor` anywhere
 * in the expression, CSS-wide keywords, and CSS Color 4 system colors.
 */
declare function isComputationallyIndependentColor(value: string): boolean;
/**
 * Serializes a {@link ResolvedTheme} into deterministic static CSS: an optional `@layer`
 * wrapper, the base `:root` block (`color-scheme` + variables + legacy aliases), one
 * `[data-theme="…"]` block per theme patch, and optional top-level `@custom-media` /
 * `@property` at-rules. The same resolved theme always produces byte-for-byte identical
 * output. The function performs no naming and no reference resolution — it reads names and
 * values verbatim from the resolved theme (P-D14).
 *
 * @param resolved output of `resolveTheme`
 * @param opts layer/selector/attribute names and at-rule toggles
 * @example
 * ```ts
 * const css = serializeThemeCss(resolved, { layer: 'themeply.tokens' })
 * // "@layer themeply.tokens { :root { color-scheme: light; --color-bg-page: … } }"
 * ```
 */
declare function serializeThemeCss(resolved: ResolvedTheme, opts?: SerializeCssOptions): string;
//#endregion
export { SerializeCssOptions, isComputationallyIndependentColor, serializeThemeCss };
```

### File `dist/types.d.ts`

```dts
//#region src/types.d.ts
/**
 * Модель типов Themeply (P1.1): branded Token, well-known sys-группы, выход резолвера.
 */
/**
 * Realm-safe branding symbol (shared across Vitest/jiti/CJS-ESM realms, still excluded
 * from public package entrypoints so structural literals cannot spoof Token).
 */
declare const TOKEN_BRAND: unique symbol;
/** Автокомплит известных значений без запрета произвольных строк. */
type AutoComplete<T extends string> = T | (string & {});
/** 10 типов ядра v1 (подмножество DTCG-13 + собственный composite 'text'). */
type TokenType = 'color' | 'dimension' | 'number' | 'fontFamily' | 'fontWeight' | 'duration' | 'cubicBezier' | 'shadow' | 'gradient' | 'text';
/** Composite text-токен: пара значений для double-dash companion (R-11 §3). */
interface TextStyleValue {
  /** font-size, строка с единицами: '1.5rem' */
  size: string;
  /** line-height: unitless-число или строка */
  lineHeight?: number | string | undefined;
}
type TokenLeafInput = string | number | TextStyleValue | Token;
interface TokenTreeInput {
  [key: string]: TokenLeafInput | TokenTreeInput;
}
/** Recursive token group constraint preserving leaf types across arbitrary nesting depth. */
type TokenGroupInput<Leaf extends TokenLeafInput> = {
  [key: string]: Leaf | TokenGroupInput<Leaf>;
};
/** Exact structural match for `TextStyleValue`: objects with extra keys (e.g. `{ size, radius }`) are nested groups. */
type IsExactTextStyle<V> = V extends TextStyleValue ? Exclude<keyof V, 'size' | 'lineHeight'> extends never ? true : false : false;
/** Type-level mirror of runtime `isLeaf`: primitives, branded `Token`, or exact `TextStyleValue`. */
type IsTokenLeaf<V> = V extends string | number | Token ? true : IsExactTextStyle<V>;
/** Лист после defineTokens/defineTheme. Иммутабелен (Object.freeze — P1.2). */
interface Token<TType extends TokenType = TokenType> {
  readonly [TOKEN_BRAND]: true;
  readonly type: TType;
  /** Полный путь от группы: ['color','forest','600'] */
  readonly path: readonly string[];
  /** Авторское значение; Token — если это ссылка на другой токен. */
  readonly value: string | number | TextStyleValue | Token;
}
/** Type guard: отличает Token от структурно похожего объекта по наличию бренд-символа. */
declare function isToken(v: unknown): v is Token;
/**
 * Type-level mirror of the runtime group → {@link TokenType} table (`GROUP_TYPE_MAP` in
 * `define.ts`, kept in sync by a `satisfies` check there).
 */
interface WellKnownGroupTypes {
  color: 'color';
  space: 'dimension';
  radius: 'dimension';
  text: 'text';
  font: 'fontFamily';
  fontWeight: 'fontWeight';
  tracking: 'dimension';
  leading: 'number';
  shadow: 'shadow';
  gradient: 'gradient';
  z: 'number';
  ease: 'cubicBezier';
  duration: 'duration';
  breakpoint: 'dimension';
}
/**
 * Token type a group forces on its leaves, or `undefined` when the group is not well-known.
 */
type GroupTokenType<G extends string> = string extends G ? TokenType : G extends keyof WellKnownGroupTypes ? WellKnownGroupTypes[G] : undefined;
/**
 * Static counterpart of the runtime value heuristic for groups outside the table.
 */
type InferLeafTokenType<V> = V extends Token<infer R> ? R : IsExactTextStyle<V> extends true ? 'text' : V extends number ? 'number' : TokenType;
/**
 * Дерево после оборачивания листьев. `TType` — тип, навязанный группой (well-known группа);
 * `undefined` — выводить тип каждого листа по значению.
 */
type Tokenized<T, TType extends TokenType | undefined = undefined> = { readonly [K in keyof T]: IsTokenLeaf<T[K]> extends true ? Token<TType extends TokenType ? TType : InferLeafTokenType<T[K]>> : Tokenized<T[K], TType> };
/** A wrapped sys tree: every root group is {@link Tokenized} with its group's token type. */
type TokenizedSys<TSys> = { readonly [G in keyof TSys]: Tokenized<TSys[G], G extends string ? GroupTokenType<G> : undefined> };
/** Well-known sys-группы (master §4.2). Каждая опциональна; поддерживает вложенные подгруппы. */
interface WellKnownSys {
  color?: TokenTreeInput;
  space?: TokenGroupInput<string | Token>;
  radius?: TokenGroupInput<string | Token>;
  text?: TokenGroupInput<TextStyleValue | Token>;
  font?: TokenGroupInput<string | Token>;
  fontWeight?: TokenGroupInput<number | string | Token>;
  tracking?: TokenGroupInput<string | Token>;
  leading?: TokenGroupInput<number | string | Token>;
  shadow?: TokenGroupInput<string | Token>;
  gradient?: TokenGroupInput<string | Token>;
  z?: TokenGroupInput<number | Token>;
  ease?: TokenGroupInput<string | Token>;
  duration?: TokenGroupInput<string | Token>;
  breakpoint?: TokenGroupInput<string | Token>;
}
type SysTreeInput = WellKnownSys & {
  [group: string]: TokenTreeInput | undefined;
};
/** Глубокий частичный патч sys-дерева (тема/тенант). Ключи ⊆ базового дерева. */
type SysPatch<T> = { [K in keyof T]?: IsTokenLeaf<NonNullable<T[K]>> extends true ? TokenLeafInput : string extends keyof NonNullable<T[K]> ? TokenTreeInput : SysPatch<NonNullable<T[K]>> };
/** Определение темы (выход defineTheme — P1.2). */
interface ThemeDefinition<TSys extends SysTreeInput = SysTreeInput, TTheme extends string = string> {
  readonly sys: TokenizedSys<TSys>;
  readonly themes: Readonly<Record<TTheme, SysPatch<TSys>>>;
  readonly schemes: Readonly<Record<string, 'light' | 'dark'>>;
}
/** Брендированная var()-ссылка. */
type CssVarRef = `var(--${string})`;
type CssVarName = `--${string}`;
interface ResolvedToken {
  readonly path: readonly string[];
  readonly varName: CssVarName;
  readonly type: TokenType;
  /** Финальное CSS-значение (цепочки ссылок схлопнуты). */
  readonly value: string;
  /** varName непосредственной цели ссылки — для var-chain эмита (P-D13). */
  readonly ref?: CssVarName | undefined;
}
interface ResolvedTheme<TTheme extends string = string> {
  readonly tokens: readonly ResolvedToken[];
  readonly themes: Readonly<Record<TTheme, readonly ResolvedToken[]>>;
  readonly aliases: ReadonlyArray<{
    alias: CssVarName;
    target: CssVarName;
  }>;
  readonly breakpoints: Readonly<Record<string, {
    value: string;
    px: number | null;
  }>>;
  /** Плоский словарь базы varName→value — вход applier'а и адаптеров. */
  readonly vars: Readonly<Record<string, string>>;
  readonly schemes: Readonly<Record<string, 'light' | 'dark'>>;
  /** Direct CSS-variable dependents per target variable in deterministic order. */
  readonly dependents?: Readonly<Record<CssVarName, readonly CssVarName[]>> | undefined;
}
//#endregion
export { AutoComplete, CssVarName, CssVarRef, GroupTokenType, InferLeafTokenType, IsExactTextStyle, IsTokenLeaf, ResolvedTheme, ResolvedToken, SysPatch, SysTreeInput, TOKEN_BRAND, TextStyleValue, ThemeDefinition, Token, TokenGroupInput, TokenLeafInput, TokenTreeInput, TokenType, Tokenized, TokenizedSys, WellKnownGroupTypes, WellKnownSys, isToken };
```

## Export `./delivery`

<!-- types: ./dist/public/delivery.d.ts -->

### File `dist/public/delivery.d.ts`

```dts
import { THEMEPLY_ERROR_CODES, ThemeplyError, ThemeplyErrorCode, ThemeplyErrorOptions } from "../errors.js";
import { BuildCspArtifactInput, BuildViteManifestInput, THEMEPLY_CSP_ARTIFACT_SCHEMA_VERSION, THEMEPLY_VITE_ARTIFACT_OWNER, THEMEPLY_VITE_MANIFEST_SCHEMA_VERSION, ThemeplyCspArtifactV1, ThemeplyViteManifestCssBaseV1, ThemeplyViteManifestCssV1, ThemeplyViteManifestDeprecatedVarV1, ThemeplyViteManifestFileCssV1, ThemeplyViteManifestV1, ThemeplyViteManifestVirtualCssV1, buildCspArtifact, buildViteManifest, cspSha256Base64, deprecatedCssVariablesFromIr, serializeCspArtifact, serializeViteManifest, sha256Hex, sha256Integrity, sortedCssVariables, sortedThemeNames } from "../formats/vite-delivery.js";
export { type BuildCspArtifactInput, type BuildViteManifestInput, THEMEPLY_CSP_ARTIFACT_SCHEMA_VERSION, THEMEPLY_ERROR_CODES, THEMEPLY_VITE_ARTIFACT_OWNER, THEMEPLY_VITE_MANIFEST_SCHEMA_VERSION, type ThemeplyCspArtifactV1, ThemeplyError, type ThemeplyErrorCode, type ThemeplyErrorOptions, type ThemeplyViteManifestCssBaseV1, type ThemeplyViteManifestCssV1, type ThemeplyViteManifestDeprecatedVarV1, type ThemeplyViteManifestFileCssV1, type ThemeplyViteManifestV1, type ThemeplyViteManifestVirtualCssV1, buildCspArtifact, buildViteManifest, cspSha256Base64, deprecatedCssVariablesFromIr, serializeCspArtifact, serializeViteManifest, sha256Hex, sha256Integrity, sortedCssVariables, sortedThemeNames };
```

### File `dist/diagnostics/types.d.ts`

```dts
//#region src/diagnostics/types.d.ts
/**
 * Structured compiler diagnostic (P1.4). Serializable, framework-free.
 * Machines consume `code` and fields; formatters must not change severity or order.
 */
declare const DIAGNOSTIC_SCHEMA_VERSION: 1;
type DiagnosticSeverity = 'error' | 'warning' | 'info';
type DiagnosticFormat = 'pretty' | 'plain' | 'json' | 'github';
type DiagnosticStage = 'authoring' | 'dtcg' | 'graph' | 'normalize' | 'validate' | 'resolve' | 'transform' | 'validate-output' | 'emit' | 'serialize' | 'tenant' | 'check' | 'adapter';
interface SourceLocation {
  readonly file?: string;
  readonly line?: number;
  readonly column?: number;
  readonly jsonPointer?: string;
}
interface RelatedLocation {
  readonly message?: string;
  readonly path?: readonly string[];
  readonly source?: SourceLocation;
}
interface DiagnosticProvenance {
  readonly stage?: DiagnosticStage;
  readonly producer?: string;
}
interface Diagnostic {
  readonly code: string;
  readonly severity: DiagnosticSeverity;
  readonly message: string;
  readonly path?: readonly string[];
  readonly source?: SourceLocation;
  readonly related?: readonly RelatedLocation[];
  readonly hint?: string;
  readonly documentation?: string;
  readonly provenance?: DiagnosticProvenance;
}
interface DiagnosticFormatter {
  readonly format: DiagnosticFormat;
  render(diagnostics: readonly Diagnostic[]): string;
}
interface DiagnosticReport {
  readonly schemaVersion: typeof DIAGNOSTIC_SCHEMA_VERSION;
  readonly diagnostics: readonly Diagnostic[];
}
//#endregion
export { DIAGNOSTIC_SCHEMA_VERSION, Diagnostic, DiagnosticFormat, DiagnosticFormatter, DiagnosticProvenance, DiagnosticReport, DiagnosticSeverity, DiagnosticStage, RelatedLocation, SourceLocation };
```

### File `dist/errors.d.ts`

```dts
import { Diagnostic } from "./diagnostics/types.js";

//#region src/errors.d.ts
/** Коды ошибок ядра Themeply (P1.1) — расширяются по мере реализации P1.2–P1.7. */
declare const THEMEPLY_ERROR_CODES: readonly ["CYCLE", "UNKNOWN_PATH", "BAD_VALUE", "NAME_COLLISION", "DTCG_PARSE", "UNSAFE_PATH", "UNSAFE_CSS_TOKEN", "BAD_COLOR", "DTCG_NAME_COLLISION", "DTCG_LOSSY_IMPORT", "UNSUPPORTED_TENANT_TYPE", "PATCH_LIMIT", "PATCH_POLICY", "PATCH_UNICODE", "PATCH_CYCLE", "EXTENSION_COLLISION", "EXTENSION_CACHE", "EXTENSION_ASYNC", "VALIDATION_FAILED"];
type ThemeplyErrorCode = (typeof THEMEPLY_ERROR_CODES)[number];
interface ThemeplyErrorOptions {
  readonly path?: readonly string[] | undefined;
  readonly hint?: string | undefined;
  readonly cause?: unknown | undefined;
  readonly diagnostics?: readonly Diagnostic[] | undefined;
}
/** Единая ошибка пакета: код + сообщение (публичная поверхность — сообщение на английском). */
declare class ThemeplyError extends Error {
  readonly code: ThemeplyErrorCode;
  readonly path?: readonly string[];
  readonly hint?: string;
  readonly diagnostics?: readonly Diagnostic[];
  constructor(code: ThemeplyErrorCode, message: string, options?: ThemeplyErrorOptions);
}
//#endregion
export { THEMEPLY_ERROR_CODES, ThemeplyError, ThemeplyErrorCode, ThemeplyErrorOptions };
```

### File `dist/formats/vite-delivery.d.ts`

```dts
import { CssVarName, ResolvedTheme } from "../types.js";
import { IrDocument } from "../model/ir.js";

//#region src/formats/vite-delivery.d.ts
/** Machine contract version for PHP-readable Vite delivery manifests. */
declare const THEMEPLY_VITE_MANIFEST_SCHEMA_VERSION: 1;
/** Ownership marker written into every Themeply Vite artifact directory. */
declare const THEMEPLY_VITE_ARTIFACT_OWNER = "@themeply/vite";
declare const THEMEPLY_CSP_ARTIFACT_SCHEMA_VERSION: 1;
/** Fields shared by every CSS delivery mode of the manifest. */
interface ThemeplyViteManifestCssBaseV1 {
  readonly sha256: string;
  readonly bytes: number;
  /** Subresource-integrity form (`sha256-<base64>`). */
  readonly integrity: string;
}
/** CSS served by the Vite virtual module (`import 'virtual:themeply.css'`). */
interface ThemeplyViteManifestVirtualCssV1 extends ThemeplyViteManifestCssBaseV1 {
  readonly delivery: 'virtual';
  /** Public virtual module id. */
  readonly virtualModuleId: string;
}
/** CSS written to disk (`cssImport`), e.g. for server templates or a `<link>`. */
interface ThemeplyViteManifestFileCssV1 extends ThemeplyViteManifestCssBaseV1 {
  readonly delivery: 'file';
  /** Project-root-relative POSIX path. */
  readonly relativePath: string;
}
type ThemeplyViteManifestCssV1 = ThemeplyViteManifestVirtualCssV1 | ThemeplyViteManifestFileCssV1;
interface ThemeplyViteManifestDeprecatedVarV1 {
  readonly name: CssVarName;
  /** DTCG `$deprecated` string when provided; omitted when boolean `true`. */
  readonly message?: string;
}
interface ThemeplyViteManifestV1 {
  readonly schemaVersion: typeof THEMEPLY_VITE_MANIFEST_SCHEMA_VERSION;
  readonly owner: string;
  readonly compilerVersion: string;
  readonly fingerprint: string;
  readonly css: ThemeplyViteManifestCssV1;
  readonly themes: readonly string[];
  readonly cssVariables: readonly string[];
  /** Present when compile IR carries `$deprecated` metadata for emitted variables. */
  readonly deprecatedCssVariables?: readonly ThemeplyViteManifestDeprecatedVarV1[];
}
interface ThemeplyCspArtifactV1 {
  readonly schemaVersion: typeof THEMEPLY_CSP_ARTIFACT_SCHEMA_VERSION;
  readonly owner: string;
  readonly storageKey: string | null;
  readonly attribute: string;
  readonly script: {
    readonly content: string;
    readonly bytes: number;
    readonly sha256: string; /** Base64 digest for CSP `script-src 'sha256-…'` (exact emitted script bytes). */
    readonly cspSha256: string; /** Ready-to-use CSP source expression (`'sha256-…'`). */
    readonly directive: `'sha256-${string}'`;
  };
}
declare function sha256Hex(bytes: string): string;
declare function sha256Integrity(bytes: string): string;
declare function cspSha256Base64(script: string): string;
declare function sortedThemeNames(resolved: ResolvedTheme): readonly string[];
declare function sortedCssVariables(resolved: ResolvedTheme): readonly string[];
/** Collects deprecated CSS variables from canonical IR + resolved var names (skips `$deprecated: false`). */
declare function deprecatedCssVariablesFromIr(document: IrDocument, resolved: ResolvedTheme): readonly ThemeplyViteManifestDeprecatedVarV1[];
interface BuildViteManifestCommonInput {
  readonly owner?: string;
  readonly compilerVersion?: string;
  readonly fingerprint: string;
  readonly css: string;
  readonly resolved: ResolvedTheme;
  readonly document?: IrDocument;
}
type BuildViteManifestInput = BuildViteManifestCommonInput & ({
  readonly delivery: 'virtual';
  readonly virtualModuleId?: string;
} | {
  readonly delivery: 'file';
  readonly cssRelativePath: string;
});
/** Deterministic manifest object (stable field order for JSON.stringify). */
declare function buildViteManifest(input: BuildViteManifestInput): ThemeplyViteManifestV1;
declare function serializeViteManifest(manifest: ThemeplyViteManifestV1): string;
interface BuildCspArtifactInput {
  readonly owner?: string;
  readonly script: string;
  readonly storageKey: string | null;
  readonly attribute: string;
}
declare function buildCspArtifact(input: BuildCspArtifactInput): ThemeplyCspArtifactV1;
declare function serializeCspArtifact(artifact: ThemeplyCspArtifactV1): string;
//#endregion
export { BuildCspArtifactInput, BuildViteManifestInput, THEMEPLY_CSP_ARTIFACT_SCHEMA_VERSION, THEMEPLY_VITE_ARTIFACT_OWNER, THEMEPLY_VITE_MANIFEST_SCHEMA_VERSION, ThemeplyCspArtifactV1, ThemeplyViteManifestCssBaseV1, ThemeplyViteManifestCssV1, ThemeplyViteManifestDeprecatedVarV1, ThemeplyViteManifestFileCssV1, ThemeplyViteManifestV1, ThemeplyViteManifestVirtualCssV1, buildCspArtifact, buildViteManifest, cspSha256Base64, deprecatedCssVariablesFromIr, serializeCspArtifact, serializeViteManifest, sha256Hex, sha256Integrity, sortedCssVariables, sortedThemeNames };
```

### File `dist/model/ir.d.ts`

```dts
import { TextStyleValue, TokenType } from "../types.js";

//#region src/model/ir.d.ts
/** Canonical token identity: JSON.stringify of the path tuple (ADR ir-identity). */
type IrPath = readonly string[];
declare function canonicalId(path: IrPath): string;
interface IrSource {
  readonly kind: 'dsl' | 'dtcg';
  readonly file?: string | undefined;
  readonly pointer?: string | undefined;
}
interface IrMetadata {
  readonly description?: string | undefined;
  readonly deprecated?: boolean | string | undefined;
  readonly extensions?: Readonly<Record<string, unknown>> | undefined;
}
type IrValue = {
  readonly kind: 'literal';
  readonly type: TokenType;
  readonly value: string | number;
} | {
  readonly kind: 'composite';
  readonly type: 'text';
  readonly value: Readonly<TextStyleValue>;
} | {
  readonly kind: 'alias';
  readonly ref: IrPath;
};
interface IrToken {
  readonly id: string;
  readonly path: IrPath;
  readonly type: TokenType;
  readonly value: IrValue;
  readonly source: IrSource;
  readonly metadata: IrMetadata;
}
interface IrDocument {
  readonly tokens: readonly IrToken[];
  /** Canonical ids that belong to `ThemeDefinition.sys` (palette-only refs are omitted). */
  readonly sysIds: readonly string[];
  readonly themes: Readonly<Record<string, readonly IrToken[]>>;
  /** Per-theme ref-only targets referenced by theme patches (scoped per theme, never emitted in :root). */
  readonly themeRefs?: Readonly<Record<string, readonly IrToken[]>> | undefined;
  readonly schemes: Readonly<Record<string, 'light' | 'dark'>>;
}
//#endregion
export { IrDocument, IrMetadata, IrPath, IrSource, IrToken, IrValue, canonicalId };
```

### File `dist/types.d.ts`

```dts
//#region src/types.d.ts
/**
 * Модель типов Themeply (P1.1): branded Token, well-known sys-группы, выход резолвера.
 */
/**
 * Realm-safe branding symbol (shared across Vitest/jiti/CJS-ESM realms, still excluded
 * from public package entrypoints so structural literals cannot spoof Token).
 */
declare const TOKEN_BRAND: unique symbol;
/** Автокомплит известных значений без запрета произвольных строк. */
type AutoComplete<T extends string> = T | (string & {});
/** 10 типов ядра v1 (подмножество DTCG-13 + собственный composite 'text'). */
type TokenType = 'color' | 'dimension' | 'number' | 'fontFamily' | 'fontWeight' | 'duration' | 'cubicBezier' | 'shadow' | 'gradient' | 'text';
/** Composite text-токен: пара значений для double-dash companion (R-11 §3). */
interface TextStyleValue {
  /** font-size, строка с единицами: '1.5rem' */
  size: string;
  /** line-height: unitless-число или строка */
  lineHeight?: number | string | undefined;
}
type TokenLeafInput = string | number | TextStyleValue | Token;
interface TokenTreeInput {
  [key: string]: TokenLeafInput | TokenTreeInput;
}
/** Recursive token group constraint preserving leaf types across arbitrary nesting depth. */
type TokenGroupInput<Leaf extends TokenLeafInput> = {
  [key: string]: Leaf | TokenGroupInput<Leaf>;
};
/** Exact structural match for `TextStyleValue`: objects with extra keys (e.g. `{ size, radius }`) are nested groups. */
type IsExactTextStyle<V> = V extends TextStyleValue ? Exclude<keyof V, 'size' | 'lineHeight'> extends never ? true : false : false;
/** Type-level mirror of runtime `isLeaf`: primitives, branded `Token`, or exact `TextStyleValue`. */
type IsTokenLeaf<V> = V extends string | number | Token ? true : IsExactTextStyle<V>;
/** Лист после defineTokens/defineTheme. Иммутабелен (Object.freeze — P1.2). */
interface Token<TType extends TokenType = TokenType> {
  readonly [TOKEN_BRAND]: true;
  readonly type: TType;
  /** Полный путь от группы: ['color','forest','600'] */
  readonly path: readonly string[];
  /** Авторское значение; Token — если это ссылка на другой токен. */
  readonly value: string | number | TextStyleValue | Token;
}
/** Type guard: отличает Token от структурно похожего объекта по наличию бренд-символа. */
declare function isToken(v: unknown): v is Token;
/**
 * Type-level mirror of the runtime group → {@link TokenType} table (`GROUP_TYPE_MAP` in
 * `define.ts`, kept in sync by a `satisfies` check there).
 */
interface WellKnownGroupTypes {
  color: 'color';
  space: 'dimension';
  radius: 'dimension';
  text: 'text';
  font: 'fontFamily';
  fontWeight: 'fontWeight';
  tracking: 'dimension';
  leading: 'number';
  shadow: 'shadow';
  gradient: 'gradient';
  z: 'number';
  ease: 'cubicBezier';
  duration: 'duration';
  breakpoint: 'dimension';
}
/**
 * Token type a group forces on its leaves, or `undefined` when the group is not well-known.
 */
type GroupTokenType<G extends string> = string extends G ? TokenType : G extends keyof WellKnownGroupTypes ? WellKnownGroupTypes[G] : undefined;
/**
 * Static counterpart of the runtime value heuristic for groups outside the table.
 */
type InferLeafTokenType<V> = V extends Token<infer R> ? R : IsExactTextStyle<V> extends true ? 'text' : V extends number ? 'number' : TokenType;
/**
 * Дерево после оборачивания листьев. `TType` — тип, навязанный группой (well-known группа);
 * `undefined` — выводить тип каждого листа по значению.
 */
type Tokenized<T, TType extends TokenType | undefined = undefined> = { readonly [K in keyof T]: IsTokenLeaf<T[K]> extends true ? Token<TType extends TokenType ? TType : InferLeafTokenType<T[K]>> : Tokenized<T[K], TType> };
/** A wrapped sys tree: every root group is {@link Tokenized} with its group's token type. */
type TokenizedSys<TSys> = { readonly [G in keyof TSys]: Tokenized<TSys[G], G extends string ? GroupTokenType<G> : undefined> };
/** Well-known sys-группы (master §4.2). Каждая опциональна; поддерживает вложенные подгруппы. */
interface WellKnownSys {
  color?: TokenTreeInput;
  space?: TokenGroupInput<string | Token>;
  radius?: TokenGroupInput<string | Token>;
  text?: TokenGroupInput<TextStyleValue | Token>;
  font?: TokenGroupInput<string | Token>;
  fontWeight?: TokenGroupInput<number | string | Token>;
  tracking?: TokenGroupInput<string | Token>;
  leading?: TokenGroupInput<number | string | Token>;
  shadow?: TokenGroupInput<string | Token>;
  gradient?: TokenGroupInput<string | Token>;
  z?: TokenGroupInput<number | Token>;
  ease?: TokenGroupInput<string | Token>;
  duration?: TokenGroupInput<string | Token>;
  breakpoint?: TokenGroupInput<string | Token>;
}
type SysTreeInput = WellKnownSys & {
  [group: string]: TokenTreeInput | undefined;
};
/** Глубокий частичный патч sys-дерева (тема/тенант). Ключи ⊆ базового дерева. */
type SysPatch<T> = { [K in keyof T]?: IsTokenLeaf<NonNullable<T[K]>> extends true ? TokenLeafInput : string extends keyof NonNullable<T[K]> ? TokenTreeInput : SysPatch<NonNullable<T[K]>> };
/** Определение темы (выход defineTheme — P1.2). */
interface ThemeDefinition<TSys extends SysTreeInput = SysTreeInput, TTheme extends string = string> {
  readonly sys: TokenizedSys<TSys>;
  readonly themes: Readonly<Record<TTheme, SysPatch<TSys>>>;
  readonly schemes: Readonly<Record<string, 'light' | 'dark'>>;
}
/** Брендированная var()-ссылка. */
type CssVarRef = `var(--${string})`;
type CssVarName = `--${string}`;
interface ResolvedToken {
  readonly path: readonly string[];
  readonly varName: CssVarName;
  readonly type: TokenType;
  /** Финальное CSS-значение (цепочки ссылок схлопнуты). */
  readonly value: string;
  /** varName непосредственной цели ссылки — для var-chain эмита (P-D13). */
  readonly ref?: CssVarName | undefined;
}
interface ResolvedTheme<TTheme extends string = string> {
  readonly tokens: readonly ResolvedToken[];
  readonly themes: Readonly<Record<TTheme, readonly ResolvedToken[]>>;
  readonly aliases: ReadonlyArray<{
    alias: CssVarName;
    target: CssVarName;
  }>;
  readonly breakpoints: Readonly<Record<string, {
    value: string;
    px: number | null;
  }>>;
  /** Плоский словарь базы varName→value — вход applier'а и адаптеров. */
  readonly vars: Readonly<Record<string, string>>;
  readonly schemes: Readonly<Record<string, 'light' | 'dark'>>;
  /** Direct CSS-variable dependents per target variable in deterministic order. */
  readonly dependents?: Readonly<Record<CssVarName, readonly CssVarName[]>> | undefined;
}
//#endregion
export { AutoComplete, CssVarName, CssVarRef, GroupTokenType, InferLeafTokenType, IsExactTextStyle, IsTokenLeaf, ResolvedTheme, ResolvedToken, SysPatch, SysTreeInput, TOKEN_BRAND, TextStyleValue, ThemeDefinition, Token, TokenGroupInput, TokenLeafInput, TokenTreeInput, TokenType, Tokenized, TokenizedSys, WellKnownGroupTypes, WellKnownSys, isToken };
```

## Export `./dtcg`

<!-- types: ./dist/public/dtcg.d.ts -->

### File `dist/public/dtcg.d.ts`

```dts
import { ThemeDefinition } from "../types.js";
import { DTCGExport, ToDTCGOptions, toDTCG } from "../dtcg/to-dtcg.js";
import { FromDTCGOptions, FromDTCGResult, fromDTCG } from "../dtcg/from-dtcg.js";
import { formatColor, parseColor } from "../dtcg/color.js";
import { THEMEPLY_ERROR_CODES, ThemeplyError, ThemeplyErrorCode, ThemeplyErrorOptions } from "../errors.js";
export { type DTCGExport, type FromDTCGOptions, type FromDTCGResult, THEMEPLY_ERROR_CODES, type ThemeDefinition, ThemeplyError, type ThemeplyErrorCode, type ThemeplyErrorOptions, type ToDTCGOptions, formatColor, fromDTCG, parseColor, toDTCG };
```

### File `dist/diagnostics/types.d.ts`

```dts
//#region src/diagnostics/types.d.ts
/**
 * Structured compiler diagnostic (P1.4). Serializable, framework-free.
 * Machines consume `code` and fields; formatters must not change severity or order.
 */
declare const DIAGNOSTIC_SCHEMA_VERSION: 1;
type DiagnosticSeverity = 'error' | 'warning' | 'info';
type DiagnosticFormat = 'pretty' | 'plain' | 'json' | 'github';
type DiagnosticStage = 'authoring' | 'dtcg' | 'graph' | 'normalize' | 'validate' | 'resolve' | 'transform' | 'validate-output' | 'emit' | 'serialize' | 'tenant' | 'check' | 'adapter';
interface SourceLocation {
  readonly file?: string;
  readonly line?: number;
  readonly column?: number;
  readonly jsonPointer?: string;
}
interface RelatedLocation {
  readonly message?: string;
  readonly path?: readonly string[];
  readonly source?: SourceLocation;
}
interface DiagnosticProvenance {
  readonly stage?: DiagnosticStage;
  readonly producer?: string;
}
interface Diagnostic {
  readonly code: string;
  readonly severity: DiagnosticSeverity;
  readonly message: string;
  readonly path?: readonly string[];
  readonly source?: SourceLocation;
  readonly related?: readonly RelatedLocation[];
  readonly hint?: string;
  readonly documentation?: string;
  readonly provenance?: DiagnosticProvenance;
}
interface DiagnosticFormatter {
  readonly format: DiagnosticFormat;
  render(diagnostics: readonly Diagnostic[]): string;
}
interface DiagnosticReport {
  readonly schemaVersion: typeof DIAGNOSTIC_SCHEMA_VERSION;
  readonly diagnostics: readonly Diagnostic[];
}
//#endregion
export { DIAGNOSTIC_SCHEMA_VERSION, Diagnostic, DiagnosticFormat, DiagnosticFormatter, DiagnosticProvenance, DiagnosticReport, DiagnosticSeverity, DiagnosticStage, RelatedLocation, SourceLocation };
```

### File `dist/dtcg/color.d.ts`

```dts
import { DTCGColorValue } from "./types.js";

//#region src/dtcg/color.d.ts
/**
 * Parses a CSS color string into the DTCG 2025.10 structural form. Covers all 14 spec
 * `colorSpace` values without conversion (hex/`rgb()` → `srgb`, plus `oklch()`, `hsl()`,
 * `hwb()`, `lab()`, `lch()`, `oklab()`, `color(<space> …)`) and CSS named colors. `oklch()`
 * additionally gets a zero-dep `hex` fallback (gamut-mapped per CSS Color 4 §13.2). Returns
 * `null` for anything unparsable (`var()`, `color-mix()`, unknown keyword) so the caller can
 * keep the original string as a legacy value plus a warning.
 *
 * @param css a CSS color string
 */
declare function parseColor(css: string): DTCGColorValue | null;
declare function formatColor(v: DTCGColorValue): string;
//#endregion
export { formatColor, parseColor };
```

### File `dist/dtcg/diagnostics.d.ts`

```dts
//#region src/dtcg/diagnostics.d.ts
/**
 * Structured DTCG interchange diagnostics (P0.1).
 * Emitters record explicit codes directly without regex message scraping.
 */
type DTCGDiagnosticSeverity = 'error' | 'warning' | 'info';
type DTCGDiagnosticCode = 'THEMEPLY_DTCG_UNKNOWN_TYPE' | 'THEMEPLY_DTCG_UNSUPPORTED_REF' | 'THEMEPLY_DTCG_UNSUPPORTED_ROOT' | 'THEMEPLY_DTCG_UNSUPPORTED_EXTENDS' | 'THEMEPLY_DTCG_EXTENSIONS_NOT_CARRIED' | 'THEMEPLY_DTCG_LOSSY_IMPORT' | 'THEMEPLY_DTCG_UNRESOLVED_ALIAS' | 'THEMEPLY_DTCG_EMPTY_IMPORT' | 'THEMEPLY_DTCG_UNRECOGNIZED_VALUE' | 'THEMEPLY_DTCG_COMPOSITE_UNSUPPORTED' | 'THEMEPLY_DTCG_TYPOGRAPHY_PARTIAL' | 'THEMEPLY_DTCG_UNSAFE_KEY' | 'THEMEPLY_DTCG_UNEXPECTED_NODE' | 'THEMEPLY_DTCG_BUNDLE_RESOLVER' | 'THEMEPLY_DTCG_BUNDLE_HEURISTIC' | 'THEMEPLY_DTCG_THEME_UNKNOWN_PATH' | 'THEMEPLY_DTCG_EXPORT_UNREPRESENTABLE' | 'THEMEPLY_DTCG_EXPORT_TEXT_DEGRADED';
interface DTCGDiagnostic {
  readonly code: DTCGDiagnosticCode;
  readonly severity: DTCGDiagnosticSeverity;
  readonly message: string;
  readonly path?: readonly string[];
}
//#endregion
export { DTCGDiagnostic, DTCGDiagnosticCode, DTCGDiagnosticSeverity };
```

### File `dist/dtcg/from-dtcg.d.ts`

```dts
import { ThemeDefinition } from "../types.js";
import { IrDocument } from "../model/ir.js";
import { DTCGDiagnostic } from "./diagnostics.js";
import { DTCGDocument } from "./types.js";

//#region src/dtcg/from-dtcg.d.ts
/** Options for {@link fromDTCG}. */
interface FromDTCGOptions {
  /** Explicit base filename in multi-file bundles. */
  base?: string | undefined;
  /** Explicit map `themeName -> filename` in multi-file bundles. */
  themes?: Record<string, string> | undefined;
  /** Empty import behavior: `'warn'` (default) or `'error'` (`ThemeplyError('DTCG_PARSE')`). */
  onEmpty?: 'warn' | 'error' | undefined;
  /** Allow lossy imports (dropped third-party `$extensions`, unsupported composites). Default `false`. */
  allowLossy?: boolean | undefined;
  /** Resolver Module 2025.10 modifier inputs (`modifierName -> contextName`) to flatten multi-axis bundles. */
  inputs?: Readonly<Record<string, string>> | undefined;
}
/** Import result carrying runtime `ThemeDefinition`, canonical `IrDocument`, warnings & diagnostics. */
interface FromDTCGResult {
  definition: ThemeDefinition;
  document: IrDocument;
  warnings: string[];
  diagnostics: DTCGDiagnostic[];
}
/**
 * Imports a DTCG Format 2025.10 document (or a multi-file bundle) into a runtime
 * {@link ThemeDefinition} and canonical {@link IrDocument} plus structured diagnostics.
 */
declare function fromDTCG(files: DTCGDocument | Record<string, DTCGDocument>, opts?: FromDTCGOptions): FromDTCGResult;
//#endregion
export { FromDTCGOptions, FromDTCGResult, fromDTCG };
```

### File `dist/dtcg/to-dtcg.d.ts`

```dts
import { ThemeDefinition } from "../types.js";
import { IrDocument } from "../model/ir.js";
import { DTCGDiagnostic } from "./diagnostics.js";
import { DTCGDocument } from "./types.js";

//#region src/dtcg/to-dtcg.d.ts
/** Export options for {@link toDTCG}. */
interface ToDTCGOptions {
  /** Emit one patch file per theme (`<theme>.tokens.json`). Default `true`; `false` emits base only. */
  splitThemes?: boolean | undefined;
  /** Emit `themeply.resolver.json` (Resolver Module 2025.10). Default `true` when themes exist. */
  resolverFile?: boolean | undefined;
}
/** Export bundle: `<filename> -> DTCGDocument` + structured warnings/diagnostics. */
interface DTCGExport {
  files: Record<string, DTCGDocument>;
  warnings: string[];
  diagnostics: DTCGDiagnostic[];
}
/**
 * Exports a {@link ThemeDefinition} or {@link IrDocument} to DTCG Format 2025.10 multi-file bundle.
 */
declare function toDTCG(input: ThemeDefinition | IrDocument, opts?: ToDTCGOptions): DTCGExport;
//#endregion
export { DTCGExport, ToDTCGOptions, toDTCG };
```

### File `dist/dtcg/types.d.ts`

```dts
//#region src/dtcg/types.d.ts
/**
 * Минимальные структурные типы DTCG-документа (P1.7).
 *
 * Это НЕ публичная поверхность пакета (P1.8 их не реэкспортирует) — только внутренний
 * контракт мостов `to-dtcg`/`from-dtcg` и микро-парсера цвета. Форма — по DTCG Format
 * Module 2025.10 (https://www.designtokens.org/TR/2025.10/format/), скоуп v1 — P-D15.
 */
/**
 * Структурная форма цвета DTCG 2025.10 (Color module).
 * `colorSpace` — идентификатор CSS Color 4 (`srgb`, `oklch`, `display-p3`, …);
 * `components` — числа, длина/диапазоны зависят от colorSpace (srgb: 3 × [0,1]);
 * `alpha` — опционален (деф. 1); `hex` — опциональный 6-значный fallback без альфы.
 */
interface DTCGColorValue {
  colorSpace: string;
  components: number[];
  alpha?: number;
  hex?: string;
}
/** DTCG-документ: дерево групп/токенов/`$`-полей. */
type DTCGDocument = Record<string, unknown>;
//#endregion
export { DTCGColorValue, DTCGDocument };
```

### File `dist/errors.d.ts`

```dts
import { Diagnostic } from "./diagnostics/types.js";

//#region src/errors.d.ts
/** Коды ошибок ядра Themeply (P1.1) — расширяются по мере реализации P1.2–P1.7. */
declare const THEMEPLY_ERROR_CODES: readonly ["CYCLE", "UNKNOWN_PATH", "BAD_VALUE", "NAME_COLLISION", "DTCG_PARSE", "UNSAFE_PATH", "UNSAFE_CSS_TOKEN", "BAD_COLOR", "DTCG_NAME_COLLISION", "DTCG_LOSSY_IMPORT", "UNSUPPORTED_TENANT_TYPE", "PATCH_LIMIT", "PATCH_POLICY", "PATCH_UNICODE", "PATCH_CYCLE", "EXTENSION_COLLISION", "EXTENSION_CACHE", "EXTENSION_ASYNC", "VALIDATION_FAILED"];
type ThemeplyErrorCode = (typeof THEMEPLY_ERROR_CODES)[number];
interface ThemeplyErrorOptions {
  readonly path?: readonly string[] | undefined;
  readonly hint?: string | undefined;
  readonly cause?: unknown | undefined;
  readonly diagnostics?: readonly Diagnostic[] | undefined;
}
/** Единая ошибка пакета: код + сообщение (публичная поверхность — сообщение на английском). */
declare class ThemeplyError extends Error {
  readonly code: ThemeplyErrorCode;
  readonly path?: readonly string[];
  readonly hint?: string;
  readonly diagnostics?: readonly Diagnostic[];
  constructor(code: ThemeplyErrorCode, message: string, options?: ThemeplyErrorOptions);
}
//#endregion
export { THEMEPLY_ERROR_CODES, ThemeplyError, ThemeplyErrorCode, ThemeplyErrorOptions };
```

### File `dist/model/ir.d.ts`

```dts
import { TextStyleValue, TokenType } from "../types.js";

//#region src/model/ir.d.ts
/** Canonical token identity: JSON.stringify of the path tuple (ADR ir-identity). */
type IrPath = readonly string[];
declare function canonicalId(path: IrPath): string;
interface IrSource {
  readonly kind: 'dsl' | 'dtcg';
  readonly file?: string | undefined;
  readonly pointer?: string | undefined;
}
interface IrMetadata {
  readonly description?: string | undefined;
  readonly deprecated?: boolean | string | undefined;
  readonly extensions?: Readonly<Record<string, unknown>> | undefined;
}
type IrValue = {
  readonly kind: 'literal';
  readonly type: TokenType;
  readonly value: string | number;
} | {
  readonly kind: 'composite';
  readonly type: 'text';
  readonly value: Readonly<TextStyleValue>;
} | {
  readonly kind: 'alias';
  readonly ref: IrPath;
};
interface IrToken {
  readonly id: string;
  readonly path: IrPath;
  readonly type: TokenType;
  readonly value: IrValue;
  readonly source: IrSource;
  readonly metadata: IrMetadata;
}
interface IrDocument {
  readonly tokens: readonly IrToken[];
  /** Canonical ids that belong to `ThemeDefinition.sys` (palette-only refs are omitted). */
  readonly sysIds: readonly string[];
  readonly themes: Readonly<Record<string, readonly IrToken[]>>;
  /** Per-theme ref-only targets referenced by theme patches (scoped per theme, never emitted in :root). */
  readonly themeRefs?: Readonly<Record<string, readonly IrToken[]>> | undefined;
  readonly schemes: Readonly<Record<string, 'light' | 'dark'>>;
}
//#endregion
export { IrDocument, IrMetadata, IrPath, IrSource, IrToken, IrValue, canonicalId };
```

### File `dist/types.d.ts`

```dts
//#region src/types.d.ts
/**
 * Модель типов Themeply (P1.1): branded Token, well-known sys-группы, выход резолвера.
 */
/**
 * Realm-safe branding symbol (shared across Vitest/jiti/CJS-ESM realms, still excluded
 * from public package entrypoints so structural literals cannot spoof Token).
 */
declare const TOKEN_BRAND: unique symbol;
/** Автокомплит известных значений без запрета произвольных строк. */
type AutoComplete<T extends string> = T | (string & {});
/** 10 типов ядра v1 (подмножество DTCG-13 + собственный composite 'text'). */
type TokenType = 'color' | 'dimension' | 'number' | 'fontFamily' | 'fontWeight' | 'duration' | 'cubicBezier' | 'shadow' | 'gradient' | 'text';
/** Composite text-токен: пара значений для double-dash companion (R-11 §3). */
interface TextStyleValue {
  /** font-size, строка с единицами: '1.5rem' */
  size: string;
  /** line-height: unitless-число или строка */
  lineHeight?: number | string | undefined;
}
type TokenLeafInput = string | number | TextStyleValue | Token;
interface TokenTreeInput {
  [key: string]: TokenLeafInput | TokenTreeInput;
}
/** Recursive token group constraint preserving leaf types across arbitrary nesting depth. */
type TokenGroupInput<Leaf extends TokenLeafInput> = {
  [key: string]: Leaf | TokenGroupInput<Leaf>;
};
/** Exact structural match for `TextStyleValue`: objects with extra keys (e.g. `{ size, radius }`) are nested groups. */
type IsExactTextStyle<V> = V extends TextStyleValue ? Exclude<keyof V, 'size' | 'lineHeight'> extends never ? true : false : false;
/** Type-level mirror of runtime `isLeaf`: primitives, branded `Token`, or exact `TextStyleValue`. */
type IsTokenLeaf<V> = V extends string | number | Token ? true : IsExactTextStyle<V>;
/** Лист после defineTokens/defineTheme. Иммутабелен (Object.freeze — P1.2). */
interface Token<TType extends TokenType = TokenType> {
  readonly [TOKEN_BRAND]: true;
  readonly type: TType;
  /** Полный путь от группы: ['color','forest','600'] */
  readonly path: readonly string[];
  /** Авторское значение; Token — если это ссылка на другой токен. */
  readonly value: string | number | TextStyleValue | Token;
}
/** Type guard: отличает Token от структурно похожего объекта по наличию бренд-символа. */
declare function isToken(v: unknown): v is Token;
/**
 * Type-level mirror of the runtime group → {@link TokenType} table (`GROUP_TYPE_MAP` in
 * `define.ts`, kept in sync by a `satisfies` check there).
 */
interface WellKnownGroupTypes {
  color: 'color';
  space: 'dimension';
  radius: 'dimension';
  text: 'text';
  font: 'fontFamily';
  fontWeight: 'fontWeight';
  tracking: 'dimension';
  leading: 'number';
  shadow: 'shadow';
  gradient: 'gradient';
  z: 'number';
  ease: 'cubicBezier';
  duration: 'duration';
  breakpoint: 'dimension';
}
/**
 * Token type a group forces on its leaves, or `undefined` when the group is not well-known.
 */
type GroupTokenType<G extends string> = string extends G ? TokenType : G extends keyof WellKnownGroupTypes ? WellKnownGroupTypes[G] : undefined;
/**
 * Static counterpart of the runtime value heuristic for groups outside the table.
 */
type InferLeafTokenType<V> = V extends Token<infer R> ? R : IsExactTextStyle<V> extends true ? 'text' : V extends number ? 'number' : TokenType;
/**
 * Дерево после оборачивания листьев. `TType` — тип, навязанный группой (well-known группа);
 * `undefined` — выводить тип каждого листа по значению.
 */
type Tokenized<T, TType extends TokenType | undefined = undefined> = { readonly [K in keyof T]: IsTokenLeaf<T[K]> extends true ? Token<TType extends TokenType ? TType : InferLeafTokenType<T[K]>> : Tokenized<T[K], TType> };
/** A wrapped sys tree: every root group is {@link Tokenized} with its group's token type. */
type TokenizedSys<TSys> = { readonly [G in keyof TSys]: Tokenized<TSys[G], G extends string ? GroupTokenType<G> : undefined> };
/** Well-known sys-группы (master §4.2). Каждая опциональна; поддерживает вложенные подгруппы. */
interface WellKnownSys {
  color?: TokenTreeInput;
  space?: TokenGroupInput<string | Token>;
  radius?: TokenGroupInput<string | Token>;
  text?: TokenGroupInput<TextStyleValue | Token>;
  font?: TokenGroupInput<string | Token>;
  fontWeight?: TokenGroupInput<number | string | Token>;
  tracking?: TokenGroupInput<string | Token>;
  leading?: TokenGroupInput<number | string | Token>;
  shadow?: TokenGroupInput<string | Token>;
  gradient?: TokenGroupInput<string | Token>;
  z?: TokenGroupInput<number | Token>;
  ease?: TokenGroupInput<string | Token>;
  duration?: TokenGroupInput<string | Token>;
  breakpoint?: TokenGroupInput<string | Token>;
}
type SysTreeInput = WellKnownSys & {
  [group: string]: TokenTreeInput | undefined;
};
/** Глубокий частичный патч sys-дерева (тема/тенант). Ключи ⊆ базового дерева. */
type SysPatch<T> = { [K in keyof T]?: IsTokenLeaf<NonNullable<T[K]>> extends true ? TokenLeafInput : string extends keyof NonNullable<T[K]> ? TokenTreeInput : SysPatch<NonNullable<T[K]>> };
/** Определение темы (выход defineTheme — P1.2). */
interface ThemeDefinition<TSys extends SysTreeInput = SysTreeInput, TTheme extends string = string> {
  readonly sys: TokenizedSys<TSys>;
  readonly themes: Readonly<Record<TTheme, SysPatch<TSys>>>;
  readonly schemes: Readonly<Record<string, 'light' | 'dark'>>;
}
/** Брендированная var()-ссылка. */
type CssVarRef = `var(--${string})`;
type CssVarName = `--${string}`;
interface ResolvedToken {
  readonly path: readonly string[];
  readonly varName: CssVarName;
  readonly type: TokenType;
  /** Финальное CSS-значение (цепочки ссылок схлопнуты). */
  readonly value: string;
  /** varName непосредственной цели ссылки — для var-chain эмита (P-D13). */
  readonly ref?: CssVarName | undefined;
}
interface ResolvedTheme<TTheme extends string = string> {
  readonly tokens: readonly ResolvedToken[];
  readonly themes: Readonly<Record<TTheme, readonly ResolvedToken[]>>;
  readonly aliases: ReadonlyArray<{
    alias: CssVarName;
    target: CssVarName;
  }>;
  readonly breakpoints: Readonly<Record<string, {
    value: string;
    px: number | null;
  }>>;
  /** Плоский словарь базы varName→value — вход applier'а и адаптеров. */
  readonly vars: Readonly<Record<string, string>>;
  readonly schemes: Readonly<Record<string, 'light' | 'dark'>>;
  /** Direct CSS-variable dependents per target variable in deterministic order. */
  readonly dependents?: Readonly<Record<CssVarName, readonly CssVarName[]>> | undefined;
}
//#endregion
export { AutoComplete, CssVarName, CssVarRef, GroupTokenType, InferLeafTokenType, IsExactTextStyle, IsTokenLeaf, ResolvedTheme, ResolvedToken, SysPatch, SysTreeInput, TOKEN_BRAND, TextStyleValue, ThemeDefinition, Token, TokenGroupInput, TokenLeafInput, TokenTreeInput, TokenType, Tokenized, TokenizedSys, WellKnownGroupTypes, WellKnownSys, isToken };
```

## Export `./runtime`

<!-- types: ./dist/public/runtime.d.ts -->

### File `dist/public/runtime.d.ts`

```dts
import { CssVarName, ResolvedTheme } from "../types.js";
import { ElementLike, StyleApplier, applyTheme, clearTheme, createStyleApplier, themeVars } from "../apply.js";
import { ConstructableSheetLike, SheetApplier, SheetApplierOptions, SheetTargetLike, createSheetApplier } from "../sheet-applier.js";
import { THEMEPLY_ERROR_CODES, ThemeplyError, ThemeplyErrorCode, ThemeplyErrorOptions } from "../errors.js";
export { type ConstructableSheetLike, type CssVarName, type ElementLike, type ResolvedTheme, type SheetApplier, type SheetApplierOptions, type SheetTargetLike, type StyleApplier, THEMEPLY_ERROR_CODES, ThemeplyError, type ThemeplyErrorCode, type ThemeplyErrorOptions, applyTheme, clearTheme, createSheetApplier, createStyleApplier, themeVars };
```

### File `dist/apply.d.ts`

```dts
import { ResolvedTheme } from "./types.js";

//#region src/apply.d.ts
/** Structural minimum of a DOM element the applier writes to. */
interface ElementLike {
  style: {
    setProperty(name: string, value: string): void;
    removeProperty(name: string): string;
  };
}
/** Diffing runtime handle owning only the custom properties written through it. */
interface StyleApplier {
  apply(vars: Readonly<Record<string, string>>): void;
  clear(): void;
  dispose(): void;
}
/**
 * Returns the variable dictionary to apply (`resolved.vars`, or a named theme's overrides +
 * dependent aliases). Returns a fresh copy safe to mutate.
 */
declare function themeVars<TTheme extends string>(resolved: ResolvedTheme<TTheme>, theme?: NoInfer<TTheme>): Record<string, string>;
/** Writes the variables inline on `el` via `setProperty`, in key order. */
declare function applyTheme(el: ElementLike, vars: Readonly<Record<string, string>>): void;
/**
 * Creates a stateful style applier owning ONLY the custom properties written through it:
 * diffs subsequent `apply()` calls to remove stale owned variables without touching unrelated
 * inline styles, and cleans up everything on `clear()` / `dispose()`.
 */
declare function createStyleApplier(target: ElementLike): StyleApplier;
/** Removes custom properties from `el` (`removeProperty`). */
declare function clearTheme(el: ElementLike, names: readonly string[]): void;
declare function clearTheme(el: ElementLike, resolved: ResolvedTheme): void;
//#endregion
export { ElementLike, StyleApplier, applyTheme, clearTheme, createStyleApplier, themeVars };
```

### File `dist/diagnostics/types.d.ts`

```dts
//#region src/diagnostics/types.d.ts
/**
 * Structured compiler diagnostic (P1.4). Serializable, framework-free.
 * Machines consume `code` and fields; formatters must not change severity or order.
 */
declare const DIAGNOSTIC_SCHEMA_VERSION: 1;
type DiagnosticSeverity = 'error' | 'warning' | 'info';
type DiagnosticFormat = 'pretty' | 'plain' | 'json' | 'github';
type DiagnosticStage = 'authoring' | 'dtcg' | 'graph' | 'normalize' | 'validate' | 'resolve' | 'transform' | 'validate-output' | 'emit' | 'serialize' | 'tenant' | 'check' | 'adapter';
interface SourceLocation {
  readonly file?: string;
  readonly line?: number;
  readonly column?: number;
  readonly jsonPointer?: string;
}
interface RelatedLocation {
  readonly message?: string;
  readonly path?: readonly string[];
  readonly source?: SourceLocation;
}
interface DiagnosticProvenance {
  readonly stage?: DiagnosticStage;
  readonly producer?: string;
}
interface Diagnostic {
  readonly code: string;
  readonly severity: DiagnosticSeverity;
  readonly message: string;
  readonly path?: readonly string[];
  readonly source?: SourceLocation;
  readonly related?: readonly RelatedLocation[];
  readonly hint?: string;
  readonly documentation?: string;
  readonly provenance?: DiagnosticProvenance;
}
interface DiagnosticFormatter {
  readonly format: DiagnosticFormat;
  render(diagnostics: readonly Diagnostic[]): string;
}
interface DiagnosticReport {
  readonly schemaVersion: typeof DIAGNOSTIC_SCHEMA_VERSION;
  readonly diagnostics: readonly Diagnostic[];
}
//#endregion
export { DIAGNOSTIC_SCHEMA_VERSION, Diagnostic, DiagnosticFormat, DiagnosticFormatter, DiagnosticProvenance, DiagnosticReport, DiagnosticSeverity, DiagnosticStage, RelatedLocation, SourceLocation };
```

### File `dist/errors.d.ts`

```dts
import { Diagnostic } from "./diagnostics/types.js";

//#region src/errors.d.ts
/** Коды ошибок ядра Themeply (P1.1) — расширяются по мере реализации P1.2–P1.7. */
declare const THEMEPLY_ERROR_CODES: readonly ["CYCLE", "UNKNOWN_PATH", "BAD_VALUE", "NAME_COLLISION", "DTCG_PARSE", "UNSAFE_PATH", "UNSAFE_CSS_TOKEN", "BAD_COLOR", "DTCG_NAME_COLLISION", "DTCG_LOSSY_IMPORT", "UNSUPPORTED_TENANT_TYPE", "PATCH_LIMIT", "PATCH_POLICY", "PATCH_UNICODE", "PATCH_CYCLE", "EXTENSION_COLLISION", "EXTENSION_CACHE", "EXTENSION_ASYNC", "VALIDATION_FAILED"];
type ThemeplyErrorCode = (typeof THEMEPLY_ERROR_CODES)[number];
interface ThemeplyErrorOptions {
  readonly path?: readonly string[] | undefined;
  readonly hint?: string | undefined;
  readonly cause?: unknown | undefined;
  readonly diagnostics?: readonly Diagnostic[] | undefined;
}
/** Единая ошибка пакета: код + сообщение (публичная поверхность — сообщение на английском). */
declare class ThemeplyError extends Error {
  readonly code: ThemeplyErrorCode;
  readonly path?: readonly string[];
  readonly hint?: string;
  readonly diagnostics?: readonly Diagnostic[];
  constructor(code: ThemeplyErrorCode, message: string, options?: ThemeplyErrorOptions);
}
//#endregion
export { THEMEPLY_ERROR_CODES, ThemeplyError, ThemeplyErrorCode, ThemeplyErrorOptions };
```

### File `dist/sheet-applier.d.ts`

```dts
//#region src/sheet-applier.d.ts
/**
 * Constructable Stylesheets (`adoptedStyleSheets`) runtime applier with `@layer` cascade
 * isolation, Shadow DOM support, CSP-safe `<style>` fallback, and strict CSS-safety validation.
 */
interface ConstructableSheetLike {
  replaceSync(text: string): void;
}
interface SheetTargetLike {
  adoptedStyleSheets?: ConstructableSheetLike[];
  head?: {
    appendChild(node: unknown): unknown;
  } | null;
  appendChild?(node: unknown): unknown;
  createElement?(tag: string): {
    textContent: string | null;
    setAttribute(name: string, value: string): void;
    remove?(): void;
  };
  defaultView?: {
    CSSStyleSheet?: new () => ConstructableSheetLike;
  } | null;
  ownerDocument?: {
    createElement(tag: string): {
      textContent: string | null;
      setAttribute(name: string, value: string): void;
      remove?(): void;
    };
  } | null;
}
interface SheetApplierOptions {
  /** Target `Document` or `ShadowRoot`. Defaults to `globalThis.document` when available. */
  readonly target?: SheetTargetLike | undefined;
  /** CSS rule selector for `apply(vars)`. Default `':root'`. */
  readonly selector?: string | undefined;
  /** Cascade layer wrapping emitted rules, or `false` to emit unwrapped rules. Default `'themeply.tenant'`. */
  readonly layer?: string | false | undefined;
  /** Optional CSP nonce applied when falling back to an injected `<style>` element. */
  readonly nonce?: string | undefined;
}
interface SheetApplier {
  apply(vars: Readonly<Record<string, string>>): void;
  applyCss(css: string): void;
  clear(): void;
  dispose(): void;
}
/**
 * Creates a stylesheet-backed runtime applier using Constructable Stylesheets (`adoptedStyleSheets`)
 * with automatic fallback to `<style data-themeply-runtime>` when `adoptedStyleSheets` is unavailable.
 */
declare function createSheetApplier(options?: SheetApplierOptions): SheetApplier;
//#endregion
export { ConstructableSheetLike, SheetApplier, SheetApplierOptions, SheetTargetLike, createSheetApplier };
```

### File `dist/types.d.ts`

```dts
//#region src/types.d.ts
/**
 * Модель типов Themeply (P1.1): branded Token, well-known sys-группы, выход резолвера.
 */
/**
 * Realm-safe branding symbol (shared across Vitest/jiti/CJS-ESM realms, still excluded
 * from public package entrypoints so structural literals cannot spoof Token).
 */
declare const TOKEN_BRAND: unique symbol;
/** Автокомплит известных значений без запрета произвольных строк. */
type AutoComplete<T extends string> = T | (string & {});
/** 10 типов ядра v1 (подмножество DTCG-13 + собственный composite 'text'). */
type TokenType = 'color' | 'dimension' | 'number' | 'fontFamily' | 'fontWeight' | 'duration' | 'cubicBezier' | 'shadow' | 'gradient' | 'text';
/** Composite text-токен: пара значений для double-dash companion (R-11 §3). */
interface TextStyleValue {
  /** font-size, строка с единицами: '1.5rem' */
  size: string;
  /** line-height: unitless-число или строка */
  lineHeight?: number | string | undefined;
}
type TokenLeafInput = string | number | TextStyleValue | Token;
interface TokenTreeInput {
  [key: string]: TokenLeafInput | TokenTreeInput;
}
/** Recursive token group constraint preserving leaf types across arbitrary nesting depth. */
type TokenGroupInput<Leaf extends TokenLeafInput> = {
  [key: string]: Leaf | TokenGroupInput<Leaf>;
};
/** Exact structural match for `TextStyleValue`: objects with extra keys (e.g. `{ size, radius }`) are nested groups. */
type IsExactTextStyle<V> = V extends TextStyleValue ? Exclude<keyof V, 'size' | 'lineHeight'> extends never ? true : false : false;
/** Type-level mirror of runtime `isLeaf`: primitives, branded `Token`, or exact `TextStyleValue`. */
type IsTokenLeaf<V> = V extends string | number | Token ? true : IsExactTextStyle<V>;
/** Лист после defineTokens/defineTheme. Иммутабелен (Object.freeze — P1.2). */
interface Token<TType extends TokenType = TokenType> {
  readonly [TOKEN_BRAND]: true;
  readonly type: TType;
  /** Полный путь от группы: ['color','forest','600'] */
  readonly path: readonly string[];
  /** Авторское значение; Token — если это ссылка на другой токен. */
  readonly value: string | number | TextStyleValue | Token;
}
/** Type guard: отличает Token от структурно похожего объекта по наличию бренд-символа. */
declare function isToken(v: unknown): v is Token;
/**
 * Type-level mirror of the runtime group → {@link TokenType} table (`GROUP_TYPE_MAP` in
 * `define.ts`, kept in sync by a `satisfies` check there).
 */
interface WellKnownGroupTypes {
  color: 'color';
  space: 'dimension';
  radius: 'dimension';
  text: 'text';
  font: 'fontFamily';
  fontWeight: 'fontWeight';
  tracking: 'dimension';
  leading: 'number';
  shadow: 'shadow';
  gradient: 'gradient';
  z: 'number';
  ease: 'cubicBezier';
  duration: 'duration';
  breakpoint: 'dimension';
}
/**
 * Token type a group forces on its leaves, or `undefined` when the group is not well-known.
 */
type GroupTokenType<G extends string> = string extends G ? TokenType : G extends keyof WellKnownGroupTypes ? WellKnownGroupTypes[G] : undefined;
/**
 * Static counterpart of the runtime value heuristic for groups outside the table.
 */
type InferLeafTokenType<V> = V extends Token<infer R> ? R : IsExactTextStyle<V> extends true ? 'text' : V extends number ? 'number' : TokenType;
/**
 * Дерево после оборачивания листьев. `TType` — тип, навязанный группой (well-known группа);
 * `undefined` — выводить тип каждого листа по значению.
 */
type Tokenized<T, TType extends TokenType | undefined = undefined> = { readonly [K in keyof T]: IsTokenLeaf<T[K]> extends true ? Token<TType extends TokenType ? TType : InferLeafTokenType<T[K]>> : Tokenized<T[K], TType> };
/** A wrapped sys tree: every root group is {@link Tokenized} with its group's token type. */
type TokenizedSys<TSys> = { readonly [G in keyof TSys]: Tokenized<TSys[G], G extends string ? GroupTokenType<G> : undefined> };
/** Well-known sys-группы (master §4.2). Каждая опциональна; поддерживает вложенные подгруппы. */
interface WellKnownSys {
  color?: TokenTreeInput;
  space?: TokenGroupInput<string | Token>;
  radius?: TokenGroupInput<string | Token>;
  text?: TokenGroupInput<TextStyleValue | Token>;
  font?: TokenGroupInput<string | Token>;
  fontWeight?: TokenGroupInput<number | string | Token>;
  tracking?: TokenGroupInput<string | Token>;
  leading?: TokenGroupInput<number | string | Token>;
  shadow?: TokenGroupInput<string | Token>;
  gradient?: TokenGroupInput<string | Token>;
  z?: TokenGroupInput<number | Token>;
  ease?: TokenGroupInput<string | Token>;
  duration?: TokenGroupInput<string | Token>;
  breakpoint?: TokenGroupInput<string | Token>;
}
type SysTreeInput = WellKnownSys & {
  [group: string]: TokenTreeInput | undefined;
};
/** Глубокий частичный патч sys-дерева (тема/тенант). Ключи ⊆ базового дерева. */
type SysPatch<T> = { [K in keyof T]?: IsTokenLeaf<NonNullable<T[K]>> extends true ? TokenLeafInput : string extends keyof NonNullable<T[K]> ? TokenTreeInput : SysPatch<NonNullable<T[K]>> };
/** Определение темы (выход defineTheme — P1.2). */
interface ThemeDefinition<TSys extends SysTreeInput = SysTreeInput, TTheme extends string = string> {
  readonly sys: TokenizedSys<TSys>;
  readonly themes: Readonly<Record<TTheme, SysPatch<TSys>>>;
  readonly schemes: Readonly<Record<string, 'light' | 'dark'>>;
}
/** Брендированная var()-ссылка. */
type CssVarRef = `var(--${string})`;
type CssVarName = `--${string}`;
interface ResolvedToken {
  readonly path: readonly string[];
  readonly varName: CssVarName;
  readonly type: TokenType;
  /** Финальное CSS-значение (цепочки ссылок схлопнуты). */
  readonly value: string;
  /** varName непосредственной цели ссылки — для var-chain эмита (P-D13). */
  readonly ref?: CssVarName | undefined;
}
interface ResolvedTheme<TTheme extends string = string> {
  readonly tokens: readonly ResolvedToken[];
  readonly themes: Readonly<Record<TTheme, readonly ResolvedToken[]>>;
  readonly aliases: ReadonlyArray<{
    alias: CssVarName;
    target: CssVarName;
  }>;
  readonly breakpoints: Readonly<Record<string, {
    value: string;
    px: number | null;
  }>>;
  /** Плоский словарь базы varName→value — вход applier'а и адаптеров. */
  readonly vars: Readonly<Record<string, string>>;
  readonly schemes: Readonly<Record<string, 'light' | 'dark'>>;
  /** Direct CSS-variable dependents per target variable in deterministic order. */
  readonly dependents?: Readonly<Record<CssVarName, readonly CssVarName[]>> | undefined;
}
//#endregion
export { AutoComplete, CssVarName, CssVarRef, GroupTokenType, InferLeafTokenType, IsExactTextStyle, IsTokenLeaf, ResolvedTheme, ResolvedToken, SysPatch, SysTreeInput, TOKEN_BRAND, TextStyleValue, ThemeDefinition, Token, TokenGroupInput, TokenLeafInput, TokenTreeInput, TokenType, Tokenized, TokenizedSys, WellKnownGroupTypes, WellKnownSys, isToken };
```

## Export `./tenant`

<!-- types: ./dist/public/tenant.d.ts -->

### File `dist/public/tenant.d.ts`

```dts
import { ResolvedTheme } from "../types.js";
import { DEFAULT_TENANT_TRUST, TENANT_PATCH_POLICIES, TenantPatchPolicy, TenantPatchPolicyOptions, TenantTrustLevel, resolveTenantPatchPolicy } from "../patch-policy.js";
import { ApplyPatchOptions, ApplyPatchResult, ComposeTenantOptions, ComposeTenantResult, SerializePatchOptions, TenantThemePatch, applyTenantThemePatch, applyThemePatch, composeTenantTheme, serializeThemePatch } from "../patch.js";
import { ALLOWED_TENANT_TYPES, TextStyleTenantValue } from "../patch-grammar.js";
import { JsonSchema, JsonSchemaNode, TenantSchemaOptions, tenantThemeSchema } from "../schema.js";
import { THEMEPLY_ERROR_CODES, ThemeplyError, ThemeplyErrorCode, ThemeplyErrorOptions } from "../errors.js";
export { ALLOWED_TENANT_TYPES, type ApplyPatchOptions, type ApplyPatchResult, type ComposeTenantOptions, type ComposeTenantResult, DEFAULT_TENANT_TRUST, type JsonSchema, type JsonSchemaNode, type ResolvedTheme, type SerializePatchOptions, TENANT_PATCH_POLICIES, THEMEPLY_ERROR_CODES, type TenantPatchPolicy, type TenantPatchPolicyOptions, type TenantSchemaOptions, type TenantThemePatch, type TenantTrustLevel, type TextStyleTenantValue, ThemeplyError, type ThemeplyErrorCode, type ThemeplyErrorOptions, applyTenantThemePatch, applyThemePatch, composeTenantTheme, resolveTenantPatchPolicy, serializeThemePatch, tenantThemeSchema };
```

### File `dist/diagnostics/types.d.ts`

```dts
//#region src/diagnostics/types.d.ts
/**
 * Structured compiler diagnostic (P1.4). Serializable, framework-free.
 * Machines consume `code` and fields; formatters must not change severity or order.
 */
declare const DIAGNOSTIC_SCHEMA_VERSION: 1;
type DiagnosticSeverity = 'error' | 'warning' | 'info';
type DiagnosticFormat = 'pretty' | 'plain' | 'json' | 'github';
type DiagnosticStage = 'authoring' | 'dtcg' | 'graph' | 'normalize' | 'validate' | 'resolve' | 'transform' | 'validate-output' | 'emit' | 'serialize' | 'tenant' | 'check' | 'adapter';
interface SourceLocation {
  readonly file?: string;
  readonly line?: number;
  readonly column?: number;
  readonly jsonPointer?: string;
}
interface RelatedLocation {
  readonly message?: string;
  readonly path?: readonly string[];
  readonly source?: SourceLocation;
}
interface DiagnosticProvenance {
  readonly stage?: DiagnosticStage;
  readonly producer?: string;
}
interface Diagnostic {
  readonly code: string;
  readonly severity: DiagnosticSeverity;
  readonly message: string;
  readonly path?: readonly string[];
  readonly source?: SourceLocation;
  readonly related?: readonly RelatedLocation[];
  readonly hint?: string;
  readonly documentation?: string;
  readonly provenance?: DiagnosticProvenance;
}
interface DiagnosticFormatter {
  readonly format: DiagnosticFormat;
  render(diagnostics: readonly Diagnostic[]): string;
}
interface DiagnosticReport {
  readonly schemaVersion: typeof DIAGNOSTIC_SCHEMA_VERSION;
  readonly diagnostics: readonly Diagnostic[];
}
//#endregion
export { DIAGNOSTIC_SCHEMA_VERSION, Diagnostic, DiagnosticFormat, DiagnosticFormatter, DiagnosticProvenance, DiagnosticReport, DiagnosticSeverity, DiagnosticStage, RelatedLocation, SourceLocation };
```

### File `dist/errors.d.ts`

```dts
import { Diagnostic } from "./diagnostics/types.js";

//#region src/errors.d.ts
/** Коды ошибок ядра Themeply (P1.1) — расширяются по мере реализации P1.2–P1.7. */
declare const THEMEPLY_ERROR_CODES: readonly ["CYCLE", "UNKNOWN_PATH", "BAD_VALUE", "NAME_COLLISION", "DTCG_PARSE", "UNSAFE_PATH", "UNSAFE_CSS_TOKEN", "BAD_COLOR", "DTCG_NAME_COLLISION", "DTCG_LOSSY_IMPORT", "UNSUPPORTED_TENANT_TYPE", "PATCH_LIMIT", "PATCH_POLICY", "PATCH_UNICODE", "PATCH_CYCLE", "EXTENSION_COLLISION", "EXTENSION_CACHE", "EXTENSION_ASYNC", "VALIDATION_FAILED"];
type ThemeplyErrorCode = (typeof THEMEPLY_ERROR_CODES)[number];
interface ThemeplyErrorOptions {
  readonly path?: readonly string[] | undefined;
  readonly hint?: string | undefined;
  readonly cause?: unknown | undefined;
  readonly diagnostics?: readonly Diagnostic[] | undefined;
}
/** Единая ошибка пакета: код + сообщение (публичная поверхность — сообщение на английском). */
declare class ThemeplyError extends Error {
  readonly code: ThemeplyErrorCode;
  readonly path?: readonly string[];
  readonly hint?: string;
  readonly diagnostics?: readonly Diagnostic[];
  constructor(code: ThemeplyErrorCode, message: string, options?: ThemeplyErrorOptions);
}
//#endregion
export { THEMEPLY_ERROR_CODES, ThemeplyError, ThemeplyErrorCode, ThemeplyErrorOptions };
```

### File `dist/patch-grammar.d.ts`

```dts
import { TokenType } from "./types.js";

//#region src/patch-grammar.d.ts
/** Composite text-значение патча (уже нормализовано — `lineHeight` всегда строка на выходе,
 *  даже если тенант прислал число, RAW-число коэрсится в `validateTenantTextValue`). */
interface TextStyleTenantValue {
  size: string;
  lineHeight?: string;
}
/**
 * Типы, допустимые в tenant-патче v1 (P-D70, дизайн-решение фазы). `shadow`/`gradient`/
 * `cubicBezier` — свободно-форменные CSS-строки, высший риск инъекции — остаются
 * operator-controlled; `applyThemePatch` бросает `UNSUPPORTED_TENANT_TYPE`, не молча
 * пропускает (tenant не должен думать, что кастомизация применилась).
 */
declare const ALLOWED_TENANT_TYPES: ReadonlySet<TokenType>;
//#endregion
export { ALLOWED_TENANT_TYPES, TextStyleTenantValue };
```

### File `dist/patch-policy.d.ts`

```dts
//#region src/patch-policy.d.ts
/**
 * Single source of tenant-patch security policy (P0.3). Grammar (`patch-grammar.ts`),
 * JSON Schema (`schema.ts`) and runtime (`patch.ts`) consume this immutable table —
 * three allowlists are forbidden (drift = a hole).
 *
 * Trust levels: `branding` (default, narrowest public option) · `extended` · `trusted`
 * (`trusted` is opt-in owner configuration, never implicit).
 */
declare const TENANT_TRUST_LEVELS: readonly ["branding", "extended", "trusted"];
type TenantTrustLevel = (typeof TENANT_TRUST_LEVELS)[number];
/** Default public policy — the narrowest safe option. `trusted` requires explicit selection. */
declare const DEFAULT_TENANT_TRUST: TenantTrustLevel;
interface TenantPatchBounds {
  /** Maximum object nesting from the patch root (root = 0). Rejected before deep recursion. */
  readonly maxDepth: number;
  /** Maximum own-property count across the whole patch tree. */
  readonly maxKeys: number;
  /** Maximum UTF-16 length of any string value (and of number-coerced strings). */
  readonly maxValueLength: number;
  /** Maximum UTF-16 length of any object key. */
  readonly maxKeyLength: number;
}
interface TenantPatchPolicy {
  readonly trust: TenantTrustLevel;
  readonly bounds: TenantPatchBounds;
  readonly allowPrimitivePaths: boolean;
  readonly allowInternalPaths: boolean;
  /** Token-object references in a patch (JS API only). JSON tenants cannot send these. */
  readonly allowTokenReferences: boolean;
  /** Optional allowlist of dotted token paths or prefixes overriding trust/primitive gates (internal paths stay guarded). */
  readonly allowPaths?: readonly string[] | undefined;
  /** Optional denylist of dotted token paths or prefixes taking precedence over allowPaths and trust gates. */
  readonly denyPaths?: readonly string[] | undefined;
}
interface TenantPatchPolicyOptions {
  readonly trust?: TenantTrustLevel | undefined;
  readonly allowPaths?: readonly string[] | undefined;
  readonly denyPaths?: readonly string[] | undefined;
}
declare const TENANT_PATCH_POLICIES: Readonly<Record<TenantTrustLevel, TenantPatchPolicy>>;
declare function resolveTenantPatchPolicy(trustOrOptions?: TenantTrustLevel | TenantPatchPolicyOptions): TenantPatchPolicy;
//#endregion
export { DEFAULT_TENANT_TRUST, TENANT_PATCH_POLICIES, TENANT_TRUST_LEVELS, TenantPatchBounds, TenantPatchPolicy, TenantPatchPolicyOptions, TenantTrustLevel, resolveTenantPatchPolicy };
```

### File `dist/patch.d.ts`

```dts
import { CssVarName, ResolvedTheme, TokenTreeInput } from "./types.js";
import { TenantPatchPolicyOptions, TenantTrustLevel } from "./patch-policy.js";

//#region src/patch.d.ts
/** Options for {@link applyThemePatch} / {@link serializeThemePatch}. */
interface ApplyPatchOptions {
  /** Rule selector (default `':root'`). */
  selector?: string | undefined;
  /** Cascade layer name, or `false` (default) to emit unwrapped rules. */
  layer?: string | false | undefined;
  /** Trust policy level or scoped override options. Default `'branding'`. */
  policy?: TenantTrustLevel | TenantPatchPolicyOptions | undefined;
}
/** `serializeThemePatch` shares all options of {@link ApplyPatchOptions}. */
type SerializePatchOptions = ApplyPatchOptions;
/** Validated result of a flat single-scope {@link applyThemePatch}. */
interface ApplyPatchResult {
  readonly vars: Readonly<Record<CssVarName, string>>;
  readonly css: string;
}
/** Layered multi-tenant patch covering base overrides and named theme overrides. */
interface TenantThemePatch {
  readonly base?: TokenTreeInput | undefined;
  readonly themes?: Readonly<Record<string, TokenTreeInput>> | undefined;
}
/** Options for {@link composeTenantTheme} / {@link applyTenantThemePatch}. */
interface ComposeTenantOptions extends ApplyPatchOptions {
  /** Attribute name for `[attr="theme"]` blocks (default `'data-theme'`). */
  themeAttribute?: string | undefined;
}
/** Multi-tenant composition output preserving strict precedence and per-scope isolation. */
interface ComposeTenantResult {
  readonly base: Readonly<Record<CssVarName, string>>;
  readonly themes: Readonly<Record<string, Readonly<Record<CssVarName, string>>>>;
  readonly resolvedThemes: Readonly<Record<string, Readonly<Record<CssVarName, string>>>>;
  readonly css: string;
}
/**
 * Validates a flat tenant sys-patch against `base`'s resolved token grammar and turns it into
 * frozen `{ vars, css }`. Empty `{}` patch returns empty `vars` and `":root {\n\n}\n"`.
 */
declare function applyThemePatch(base: ResolvedTheme, patch: TokenTreeInput, opts?: ApplyPatchOptions): ApplyPatchResult;
/** `.css` convenience wrapper over {@link applyThemePatch}. */
declare function serializeThemePatch(base: ResolvedTheme, patch: TokenTreeInput, opts?: SerializePatchOptions): string;
/**
 * Multi-tenant theme composer enforcing strict precedence:
 * **Library base → Tenant base → Library theme override → Tenant theme override**.
 * Empty theme scopes are omitted cleanly from both maps and serialized CSS.
 */
declare function composeTenantTheme(base: ResolvedTheme, tenant?: TenantThemePatch, opts?: ComposeTenantOptions): ComposeTenantResult;
/** Layered tenant patch applicator accepting `{ base?, themes? }` overrides cleanly. */
declare function applyTenantThemePatch(base: ResolvedTheme, patch: TenantThemePatch, opts?: ComposeTenantOptions): ComposeTenantResult;
//#endregion
export { ApplyPatchOptions, ApplyPatchResult, ComposeTenantOptions, ComposeTenantResult, SerializePatchOptions, TenantThemePatch, applyTenantThemePatch, applyThemePatch, composeTenantTheme, serializeThemePatch };
```

### File `dist/schema.d.ts`

```dts
import { ResolvedTheme } from "./types.js";
import { TenantPatchPolicyOptions, TenantTrustLevel } from "./patch-policy.js";

//#region src/schema.d.ts
/** Один узел JSON Schema — либо группа (`object`), либо лист (per-type `pattern`/composite `text`). */
type JsonSchemaNode = Readonly<Record<string, unknown>>;
/** Форма, которую строит {@link tenantThemeSchema} (подмножество draft 2020-12, используемых ключей). */
interface JsonSchema {
  readonly $schema: 'https://json-schema.org/draft/2020-12/schema';
  readonly type: 'object';
  readonly additionalProperties: false;
  readonly properties: Readonly<Record<string, JsonSchemaNode>>;
  readonly propertyNames: JsonSchemaNode;
  readonly maxProperties: number;
}
/** Options for {@link tenantThemeSchema}. `policy` defaults to `branding`; `trusted` is opt-in. */
interface TenantSchemaOptions {
  readonly policy?: TenantTrustLevel | TenantPatchPolicyOptions | undefined;
}
declare function tenantThemeSchema(base: ResolvedTheme, opts?: TenantSchemaOptions): JsonSchema;
//#endregion
export { JsonSchema, JsonSchemaNode, TenantSchemaOptions, tenantThemeSchema };
```

### File `dist/types.d.ts`

```dts
//#region src/types.d.ts
/**
 * Модель типов Themeply (P1.1): branded Token, well-known sys-группы, выход резолвера.
 */
/**
 * Realm-safe branding symbol (shared across Vitest/jiti/CJS-ESM realms, still excluded
 * from public package entrypoints so structural literals cannot spoof Token).
 */
declare const TOKEN_BRAND: unique symbol;
/** Автокомплит известных значений без запрета произвольных строк. */
type AutoComplete<T extends string> = T | (string & {});
/** 10 типов ядра v1 (подмножество DTCG-13 + собственный composite 'text'). */
type TokenType = 'color' | 'dimension' | 'number' | 'fontFamily' | 'fontWeight' | 'duration' | 'cubicBezier' | 'shadow' | 'gradient' | 'text';
/** Composite text-токен: пара значений для double-dash companion (R-11 §3). */
interface TextStyleValue {
  /** font-size, строка с единицами: '1.5rem' */
  size: string;
  /** line-height: unitless-число или строка */
  lineHeight?: number | string | undefined;
}
type TokenLeafInput = string | number | TextStyleValue | Token;
interface TokenTreeInput {
  [key: string]: TokenLeafInput | TokenTreeInput;
}
/** Recursive token group constraint preserving leaf types across arbitrary nesting depth. */
type TokenGroupInput<Leaf extends TokenLeafInput> = {
  [key: string]: Leaf | TokenGroupInput<Leaf>;
};
/** Exact structural match for `TextStyleValue`: objects with extra keys (e.g. `{ size, radius }`) are nested groups. */
type IsExactTextStyle<V> = V extends TextStyleValue ? Exclude<keyof V, 'size' | 'lineHeight'> extends never ? true : false : false;
/** Type-level mirror of runtime `isLeaf`: primitives, branded `Token`, or exact `TextStyleValue`. */
type IsTokenLeaf<V> = V extends string | number | Token ? true : IsExactTextStyle<V>;
/** Лист после defineTokens/defineTheme. Иммутабелен (Object.freeze — P1.2). */
interface Token<TType extends TokenType = TokenType> {
  readonly [TOKEN_BRAND]: true;
  readonly type: TType;
  /** Полный путь от группы: ['color','forest','600'] */
  readonly path: readonly string[];
  /** Авторское значение; Token — если это ссылка на другой токен. */
  readonly value: string | number | TextStyleValue | Token;
}
/** Type guard: отличает Token от структурно похожего объекта по наличию бренд-символа. */
declare function isToken(v: unknown): v is Token;
/**
 * Type-level mirror of the runtime group → {@link TokenType} table (`GROUP_TYPE_MAP` in
 * `define.ts`, kept in sync by a `satisfies` check there).
 */
interface WellKnownGroupTypes {
  color: 'color';
  space: 'dimension';
  radius: 'dimension';
  text: 'text';
  font: 'fontFamily';
  fontWeight: 'fontWeight';
  tracking: 'dimension';
  leading: 'number';
  shadow: 'shadow';
  gradient: 'gradient';
  z: 'number';
  ease: 'cubicBezier';
  duration: 'duration';
  breakpoint: 'dimension';
}
/**
 * Token type a group forces on its leaves, or `undefined` when the group is not well-known.
 */
type GroupTokenType<G extends string> = string extends G ? TokenType : G extends keyof WellKnownGroupTypes ? WellKnownGroupTypes[G] : undefined;
/**
 * Static counterpart of the runtime value heuristic for groups outside the table.
 */
type InferLeafTokenType<V> = V extends Token<infer R> ? R : IsExactTextStyle<V> extends true ? 'text' : V extends number ? 'number' : TokenType;
/**
 * Дерево после оборачивания листьев. `TType` — тип, навязанный группой (well-known группа);
 * `undefined` — выводить тип каждого листа по значению.
 */
type Tokenized<T, TType extends TokenType | undefined = undefined> = { readonly [K in keyof T]: IsTokenLeaf<T[K]> extends true ? Token<TType extends TokenType ? TType : InferLeafTokenType<T[K]>> : Tokenized<T[K], TType> };
/** A wrapped sys tree: every root group is {@link Tokenized} with its group's token type. */
type TokenizedSys<TSys> = { readonly [G in keyof TSys]: Tokenized<TSys[G], G extends string ? GroupTokenType<G> : undefined> };
/** Well-known sys-группы (master §4.2). Каждая опциональна; поддерживает вложенные подгруппы. */
interface WellKnownSys {
  color?: TokenTreeInput;
  space?: TokenGroupInput<string | Token>;
  radius?: TokenGroupInput<string | Token>;
  text?: TokenGroupInput<TextStyleValue | Token>;
  font?: TokenGroupInput<string | Token>;
  fontWeight?: TokenGroupInput<number | string | Token>;
  tracking?: TokenGroupInput<string | Token>;
  leading?: TokenGroupInput<number | string | Token>;
  shadow?: TokenGroupInput<string | Token>;
  gradient?: TokenGroupInput<string | Token>;
  z?: TokenGroupInput<number | Token>;
  ease?: TokenGroupInput<string | Token>;
  duration?: TokenGroupInput<string | Token>;
  breakpoint?: TokenGroupInput<string | Token>;
}
type SysTreeInput = WellKnownSys & {
  [group: string]: TokenTreeInput | undefined;
};
/** Глубокий частичный патч sys-дерева (тема/тенант). Ключи ⊆ базового дерева. */
type SysPatch<T> = { [K in keyof T]?: IsTokenLeaf<NonNullable<T[K]>> extends true ? TokenLeafInput : string extends keyof NonNullable<T[K]> ? TokenTreeInput : SysPatch<NonNullable<T[K]>> };
/** Определение темы (выход defineTheme — P1.2). */
interface ThemeDefinition<TSys extends SysTreeInput = SysTreeInput, TTheme extends string = string> {
  readonly sys: TokenizedSys<TSys>;
  readonly themes: Readonly<Record<TTheme, SysPatch<TSys>>>;
  readonly schemes: Readonly<Record<string, 'light' | 'dark'>>;
}
/** Брендированная var()-ссылка. */
type CssVarRef = `var(--${string})`;
type CssVarName = `--${string}`;
interface ResolvedToken {
  readonly path: readonly string[];
  readonly varName: CssVarName;
  readonly type: TokenType;
  /** Финальное CSS-значение (цепочки ссылок схлопнуты). */
  readonly value: string;
  /** varName непосредственной цели ссылки — для var-chain эмита (P-D13). */
  readonly ref?: CssVarName | undefined;
}
interface ResolvedTheme<TTheme extends string = string> {
  readonly tokens: readonly ResolvedToken[];
  readonly themes: Readonly<Record<TTheme, readonly ResolvedToken[]>>;
  readonly aliases: ReadonlyArray<{
    alias: CssVarName;
    target: CssVarName;
  }>;
  readonly breakpoints: Readonly<Record<string, {
    value: string;
    px: number | null;
  }>>;
  /** Плоский словарь базы varName→value — вход applier'а и адаптеров. */
  readonly vars: Readonly<Record<string, string>>;
  readonly schemes: Readonly<Record<string, 'light' | 'dark'>>;
  /** Direct CSS-variable dependents per target variable in deterministic order. */
  readonly dependents?: Readonly<Record<CssVarName, readonly CssVarName[]>> | undefined;
}
//#endregion
export { AutoComplete, CssVarName, CssVarRef, GroupTokenType, InferLeafTokenType, IsExactTextStyle, IsTokenLeaf, ResolvedTheme, ResolvedToken, SysPatch, SysTreeInput, TOKEN_BRAND, TextStyleValue, ThemeDefinition, Token, TokenGroupInput, TokenLeafInput, TokenTreeInput, TokenType, Tokenized, TokenizedSys, WellKnownGroupTypes, WellKnownSys, isToken };
```
