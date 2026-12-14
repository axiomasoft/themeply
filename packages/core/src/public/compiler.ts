/**
 * `@themeply/core/compiler` — browser-safe staged compiler, resolve, and CSS emit.
 *
 * `compileTheme` / `createCompiler` are additive: they are not on the root entry.
 * `resolveTheme` and `serializeThemeCss` are the same functions as `@themeply/core`.
 */
export { COMPILER_STAGES, COMPILER_VERSION } from '../pipeline/types'
export type {
  Compiler,
  CompilerContext,
  CompilerExtension,
  CompilerOptions,
  CompilerStage,
  CompileResult,
  DeclaredExtension,
  ExtensionCapability,
  FormatInput,
} from '../pipeline/types'
export { normalizeDsl } from '../authoring/normalize-dsl'
export { createCompiler, compileTheme } from '../pipeline/compile'
export { canonicalId } from '../model/ir'
export {
  GRAPH_MAX_DEPTH,
  buildGraph,
  compareCanonicalId,
  comparePath,
  graphHasBlockingIssue,
} from '../graph/build'
export type { GraphEdge, GraphEdgeKind, GraphIssue, IrGraph } from '../graph/build'
export { buildFingerprint } from '../pipeline/fingerprint'
export { builtinExtensions } from '../pipeline/extensions'
export type { IrDocument, IrMetadata, IrPath, IrSource, IrToken, IrValue } from '../model/ir'
export {
  assertSafeAttributeValue,
  assertSafeBanner,
  assertSafeBreakpointName,
  assertSafeColorScheme,
  assertSafeCustomMediaPrefix,
  assertSafeCustomPropertyName,
  assertSafeDeclarationValue,
  assertSafeLayerName,
  assertSafeSelector,
  assertSafeThemeAttribute,
} from '../css-safety'
export { resolveTheme } from '../resolve'
export type { ResolveOptions } from '../resolve'
export { isComputationallyIndependentColor, serializeThemeCss } from '../serialize'
export type { SerializeCssOptions } from '../serialize'
export { defineContract, validateThemeContract, createContractValidatorExtension } from '../contract'
export type {
  ContractContrastPairSpec,
  ContractTokenRule,
  StandardSchemaV1,
  ThemeContract,
  ThemeContractSpec,
} from '../contract'
export { defineAxesTheme, resolveAxesTheme, serializeAxesCss } from '../axes'
export type {
  AxesThemeConfig,
  AxesThemeDefinition,
  AxisBinding,
  CompoundVariant,
  ResolvedAxesTheme,
  ResolvedAxisContext,
  ResolvedCompoundVariant,
  SerializeAxesCssOptions,
  ThemeAxisConfig,
} from '../axes'
export { legacyV0Alias } from '../aliases/legacy-v0'
export type { AliasesOption, AliasRule } from '../aliases/legacy-v0'
export { ThemeplyError, THEMEPLY_ERROR_CODES } from '../errors'
export type { ThemeplyErrorCode, ThemeplyErrorOptions } from '../errors'
export type { ResolvedTheme, ResolvedToken, ThemeDefinition, CssVarName } from '../types'
export {
  DIAGNOSTIC_SCHEMA_VERSION,
  DIAGNOSTIC_CODES,
  aggregateDiagnostics,
  diagnosticFromDtcg,
  diagnosticFromGraphIssue,
  diagnosticFromThemeplyError,
  diagnosticFromUnknown,
  diagnosticsFromGraphIssues,
  formatDiagnostics,
} from '../diagnostics'
export type {
  Diagnostic,
  DiagnosticFormat,
  DiagnosticFormatter,
  DiagnosticProvenance,
  DiagnosticReport,
  DiagnosticSeverity,
  RelatedLocation,
  SourceLocation,
} from '../diagnostics'
