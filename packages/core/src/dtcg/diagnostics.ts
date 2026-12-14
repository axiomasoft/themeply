/**
 * Structured DTCG interchange diagnostics (P0.1).
 * Emitters record explicit codes directly without regex message scraping.
 */

import { frozenSet } from '../internal/collections'

export type DTCGDiagnosticSeverity = 'error' | 'warning' | 'info'

export type DTCGDiagnosticCode =
  | 'THEMEPLY_DTCG_UNKNOWN_TYPE'
  | 'THEMEPLY_DTCG_UNSUPPORTED_REF'
  | 'THEMEPLY_DTCG_UNSUPPORTED_ROOT'
  | 'THEMEPLY_DTCG_UNSUPPORTED_EXTENDS'
  | 'THEMEPLY_DTCG_EXTENSIONS_NOT_CARRIED'
  | 'THEMEPLY_DTCG_LOSSY_IMPORT'
  | 'THEMEPLY_DTCG_UNRESOLVED_ALIAS'
  | 'THEMEPLY_DTCG_EMPTY_IMPORT'
  | 'THEMEPLY_DTCG_UNRECOGNIZED_VALUE'
  | 'THEMEPLY_DTCG_COMPOSITE_UNSUPPORTED'
  | 'THEMEPLY_DTCG_TYPOGRAPHY_PARTIAL'
  | 'THEMEPLY_DTCG_UNSAFE_KEY'
  | 'THEMEPLY_DTCG_UNEXPECTED_NODE'
  | 'THEMEPLY_DTCG_BUNDLE_RESOLVER'
  | 'THEMEPLY_DTCG_BUNDLE_HEURISTIC'
  | 'THEMEPLY_DTCG_THEME_UNKNOWN_PATH'
  | 'THEMEPLY_DTCG_EXPORT_UNREPRESENTABLE'
  | 'THEMEPLY_DTCG_EXPORT_TEXT_DEGRADED'

export interface DTCGDiagnostic {
  readonly code: DTCGDiagnosticCode
  readonly severity: DTCGDiagnosticSeverity
  readonly message: string
  readonly path?: readonly string[]
}

export interface DTCGCollector {
  readonly warnings: string[]
  readonly diagnostics: DTCGDiagnostic[]
  push(
    code: DTCGDiagnosticCode,
    message: string,
    path?: readonly string[],
    severity?: DTCGDiagnosticSeverity,
  ): void
}

export function createDtcgCollector(): DTCGCollector {
  const warnings: string[] = []
  const diagnostics: DTCGDiagnostic[] = []
  return {
    warnings,
    diagnostics,
    push(code, message, path, severity = 'warning') {
      warnings.push(message)
      diagnostics.push(
        Object.freeze({
          code,
          severity,
          message,
          ...(path !== undefined ? { path: Object.freeze([...path]) } : {}),
        }),
      )
    },
  }
}

const LOSSY_CODES: ReadonlySet<DTCGDiagnosticCode> = frozenSet([
  'THEMEPLY_DTCG_EXTENSIONS_NOT_CARRIED',
  'THEMEPLY_DTCG_LOSSY_IMPORT',
  'THEMEPLY_DTCG_COMPOSITE_UNSUPPORTED',
  'THEMEPLY_DTCG_EXPORT_UNREPRESENTABLE',
  'THEMEPLY_DTCG_EXPORT_TEXT_DEGRADED',
  'THEMEPLY_DTCG_TYPOGRAPHY_PARTIAL',
])

export function isLossyDtcgDiagnostic(code: DTCGDiagnosticCode): boolean {
  return LOSSY_CODES.has(code)
}
