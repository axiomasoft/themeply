# @themeply/cli

> Packed `.d.ts` snapshot for public export map entries. Update with `pnpm api-report:update`.

## Export `.`

<!-- types: ./dist/index.d.ts -->

### File `dist/index.d.ts`

```dts
import { IrDocument } from "@themeply/core/compiler";
import { ThemeDefinition } from "@themeply/core/authoring";
import { Diagnostic, ResolvedTheme, TenantPatchPolicyOptions, TenantTrustLevel } from "@themeply/core";
import { JsonSchema, TenantPatchPolicyOptions as TenantPatchPolicyOptions$1, TenantTrustLevel as TenantTrustLevel$1 } from "@themeply/core/tenant";
import { AtelierDensity, ProtectedInvariants } from "@themeply/flutter";

//#region src/commands/init.d.ts
interface InitOptions {
  cwd: string;
  force?: boolean;
  tailwind?: boolean;
}
interface InitResult {
  created: string[];
  skipped: string[];
}
/** Scaffold a starter theme.config.ts (+ optional Tailwind bridge stub). Idempotent unless force. */
declare function runInit(opts: InitOptions): InitResult;
//#endregion
//#region src/commands/build.d.ts
interface BuildOptions {
  cwd: string;
  config: string;
  out: string;
  target?: string | undefined;
  tailwind?: string | undefined;
  refLayer?: 'referenced' | 'all' | 'inline' | undefined;
  aliases?: string | undefined;
  prefix?: string | undefined;
  themeAttribute?: string | undefined;
  tailwindLayers?: boolean | undefined;
  bundleDir?: string | undefined;
  classPrefix?: string | undefined;
  tokensFileName?: string | undefined;
  invariantsFileName?: string | undefined;
  densities?: readonly AtelierDensity[] | string | undefined;
  protectedInvariants?: ProtectedInvariants | undefined;
  protectedInvariantsFile?: string | undefined;
  requireOrganizationColors?: boolean | undefined;
}
interface BuildResult {
  outPath: string;
  bridgePath?: string;
}
/**
 * Compiles `opts.config` through `compileTheme` and atomically writes `opts.out`
 * (and optional Tailwind bridge at `opts.tailwind`) only after all outputs succeed in memory.
 */
declare function runBuild(opts: BuildOptions): Promise<BuildResult>;
//#endregion
//#region src/checks/types.d.ts
/**
 * `themeply check` (P4.5) — общие типы трёх линтеров (token-coverage / APCA-contrast /
 * hardcode). `Finding` — единый формат находки, печатается CLI-раннером и проверяется тестами
 * буквально (уровень/правило/сообщение/файл:строка).
 */
type Level = 'error' | 'warning';
type Rule = 'token-coverage' | 'contrast' | 'hardcode' | 'architecture';
interface Finding {
  readonly level: Level;
  readonly rule: Rule;
  readonly message: string;
  /** Stable machine code (P0.2 contrast diagnostics). */
  readonly code?: string;
  readonly file?: string;
  readonly line?: number;
}
/** Прочитанный исходник потребителя (`scanSources`) — вход coverage/hardcode-линтеров. */
interface SourceFile {
  readonly file: string;
  readonly content: string;
}
//#endregion
//#region src/commands/check.d.ts
interface CheckResult {
  readonly findings: Finding[];
  readonly diagnostics: readonly Diagnostic[];
  readonly ok: boolean;
}
interface CheckOptions {
  cwd: string;
  config: string;
  src?: readonly string[] | undefined;
  out?: string | undefined;
  tailwind?: string | undefined;
  ignore?: readonly string[] | undefined;
  prefix?: string | undefined;
  coverage?: boolean | undefined;
  contrast?: boolean | undefined;
  hardcode?: boolean | undefined;
  allowPx?: readonly number[] | undefined;
  coverageIgnorePrefixes?: readonly string[] | undefined;
  tenant?: string | undefined;
  policy?: TenantTrustLevel | TenantPatchPolicyOptions | undefined;
  strictFallbacks?: boolean | undefined;
  sysNoLiteral?: boolean | undefined;
  noPrimitiveInComponents?: boolean | undefined;
}
declare function runCheck(opts: CheckOptions): Promise<CheckResult>;
//#endregion
//#region src/commands/schema.d.ts
interface SchemaOptions {
  cwd: string;
  config: string;
  out?: string | undefined;
  prefix?: string | undefined;
  policy?: TenantTrustLevel$1 | TenantPatchPolicyOptions$1 | undefined;
}
interface SchemaResult {
  schema: JsonSchema;
  outPath?: string;
}
/** Loads `opts.config`, compiles it, and emits the draft 2020-12 tenant-patch JSON Schema. */
declare function runSchema(opts: SchemaOptions): Promise<SchemaResult>;
//#endregion
//#region src/query/types.d.ts
type CliOutputFormat = 'pretty' | 'json' | 'github';
//#endregion
//#region src/commands/inspect.d.ts
interface InspectOptions {
  cwd: string;
  config: string;
  format: CliOutputFormat;
  refLayer?: 'referenced' | 'all' | 'inline' | undefined;
  aliases?: string | undefined;
  prefix?: string | undefined;
}
declare function runInspect(opts: InspectOptions): Promise<{
  exitCode: number;
  output: string;
}>;
//#endregion
//#region src/commands/explain.d.ts
interface ExplainOptions {
  cwd: string;
  config: string;
  token: string;
  format: CliOutputFormat;
  refLayer?: 'referenced' | 'all' | 'inline' | undefined;
  aliases?: string | undefined;
  prefix?: string | undefined;
}
declare function runExplain(opts: ExplainOptions): Promise<{
  exitCode: number;
  output: string;
}>;
//#endregion
//#region src/commands/graph.d.ts
interface GraphOptions {
  cwd: string;
  config: string;
  format: CliOutputFormat;
  refLayer?: 'referenced' | 'all' | 'inline' | undefined;
  aliases?: string | undefined;
  prefix?: string | undefined;
}
declare function runGraph(opts: GraphOptions): Promise<{
  exitCode: number;
  output: string;
}>;
//#endregion
//#region src/commands/diff.d.ts
interface DiffOptions {
  cwd: string;
  oldConfig: string;
  newConfig: string;
  format: CliOutputFormat;
  refLayer?: 'referenced' | 'all' | 'inline' | undefined;
  aliases?: string | undefined;
  prefix?: string | undefined;
}
declare function runDiff(opts: DiffOptions): Promise<{
  exitCode: number;
  output: string;
}>;
//#endregion
//#region src/commands/doctor.d.ts
interface DoctorOptions {
  cwd: string;
  config: string;
  baseline?: string | undefined;
  format: CliOutputFormat;
  refLayer?: 'referenced' | 'all' | 'inline' | undefined;
  aliases?: string | undefined;
  prefix?: string | undefined;
}
declare function runDoctor(opts: DoctorOptions): Promise<{
  exitCode: number;
  output: string;
}>;
//#endregion
//#region src/commands/migrate.d.ts
interface MigrateOptions {
  cwd: string;
  fromConfig: string;
  toConfig: string;
  format: CliOutputFormat;
  refLayer?: 'referenced' | 'all' | 'inline' | undefined;
  aliases?: string | undefined;
  prefix?: string | undefined;
}
declare function runMigrate(opts: MigrateOptions): Promise<{
  exitCode: number;
  output: string;
}>;
//#endregion
//#region src/commands/mcp.d.ts
interface JsonRpcRequest {
  readonly jsonrpc?: string;
  readonly id?: string | number | null;
  readonly method: string;
  readonly params?: Record<string, unknown>;
}
interface JsonRpcResponse {
  readonly jsonrpc: '2.0';
  readonly id: string | number | null;
  readonly result?: unknown;
  readonly error?: {
    readonly code: number;
    readonly message: string;
    readonly data?: unknown;
  };
}
interface McpServerOptions {
  readonly cwd?: string | undefined;
  readonly config?: string | undefined;
}
/**
 * Creates a pure JSON-RPC 2.0 MCP request handler backed by `@themeply/cli` query/check engines.
 */
declare function createMcpHandler(defaults?: McpServerOptions): (req: JsonRpcRequest) => Promise<JsonRpcResponse | null>;
//#endregion
//#region src/checks/css-ast.d.ts
interface ExtractedVarRef {
  readonly name: string;
  readonly file: string;
  readonly line: number;
}
interface ExtractedLiteral {
  readonly kind: 'hex' | 'px' | 'color-fn';
  readonly text: string;
  readonly pxValue?: number;
  readonly inVarFallback?: boolean;
  readonly file: string;
  readonly line: number;
}
interface CssAstFacts {
  readonly declaredCustomProps: ReadonlySet<string>;
  readonly varRefs: readonly ExtractedVarRef[];
  readonly hardcodedLiterals: readonly ExtractedLiteral[];
  readonly parseErrors: readonly {
    readonly file: string;
    readonly line: number;
    readonly message: string;
  }[];
}
//#endregion
//#region src/checks/architecture.d.ts
/**
 * Flags `sys`-layer tokens authored with raw literals instead of referencing a `ref`/palette token.
 */
declare function checkSysNoLiterals(document: IrDocument): Finding[];
/**
 * Flags component CSS `var(--...)` references that target palette-only `ref` variables directly
 * instead of consuming semantic `sys` variables.
 */
declare function checkNoPrimitiveInComponents(document: IrDocument, resolved: ResolvedTheme, facts: CssAstFacts): Finding[];
//#endregion
//#region src/load-theme.d.ts
/**
 * Loads a `theme.config.ts` at `absPath` using a fresh config-relative jiti instance
 * (`moduleCache: false`) so edited configs always reload cleanly and relative imports resolve
 * from the config directory while keeping native ESM resolution for `@themeply/*` packages.
 */
declare function loadThemeConfig(absPath: string): Promise<ThemeDefinition>;
//#endregion
//#region src/checks/coverage.d.ts
interface CoverageOptions {
  /** Custom-property prefixes (e.g. `--reka-`, `--tw-`) excluded from dead-reference errors. */
  ignorePrefixes?: readonly string[] | undefined;
  /** Pre-extracted CSS AST facts to avoid reparsing sources. */
  facts?: CssAstFacts | undefined;
}
declare function checkCoverage(resolved: ResolvedTheme, sources: readonly SourceFile[], opts?: CoverageOptions): Finding[];
//#endregion
//#region src/checks/contrast.d.ts
declare function checkContrastPairs(resolved: ResolvedTheme, prefix?: string): Finding[];
//#endregion
//#region src/checks/hardcode.d.ts
interface HardcodeOptions {
  /** Allowed pixel values not flagged as hardcoded (default `[0, 1]`). */
  allowPx?: readonly number[] | undefined;
  /** Pre-extracted CSS AST facts to avoid reparsing sources. */
  facts?: CssAstFacts | undefined;
  /** Flag hardcoded literals inside `var(--x, <fallback>)` as well. Default `false`. */
  strictFallbacks?: boolean | undefined;
}
declare function checkHardcode(sources: readonly SourceFile[], opts?: HardcodeOptions): Finding[];
//#endregion
//#region src/checks/scan.d.ts
/**
 * Collects source files deterministically (sorted code-unit order) using `tinyglobby`.
 */
declare function scanSources(cwd: string, patterns: readonly string[], ignore: readonly string[]): Promise<SourceFile[]>;
//#endregion
export { type BuildOptions, type BuildResult, type CheckOptions, type CoverageOptions, type DiffOptions, type DoctorOptions, type ExplainOptions, type Finding, type GraphOptions, type HardcodeOptions, type InitOptions, type InitResult, type InspectOptions, type JsonRpcRequest, type JsonRpcResponse, type Level, type McpServerOptions, type MigrateOptions, type Rule, type SchemaOptions, type SchemaResult, type SourceFile, checkContrastPairs, checkCoverage, checkHardcode, checkNoPrimitiveInComponents, checkSysNoLiterals, createMcpHandler, loadThemeConfig, runBuild, runCheck, runDiff, runDoctor, runExplain, runGraph, runInit, runInspect, runMigrate, runSchema, scanSources };
```
