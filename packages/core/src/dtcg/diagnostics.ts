/**
 * Structured DTCG interchange diagnostics (P0.1).
 * Emitters record explicit codes directly without regex message scraping.
 */

import { frozenSet } from '../internal/collections'

export type DTCGDiagnosticSeverity = 'error' | 'warning' | 'info'

export type DTCGDiagnosticCode =
  | 'THEMEON_DTCG_UNKNOWN_TYPE'
  | 'THEMEON_DTCG_UNSUPPORTED_REF'
  | 'THEMEON_DTCG_UNSUPPORTED_ROOT'
  | 'THEMEON_DTCG_UNSUPPORTED_EXTENDS'
  | 'THEMEON_DTCG_EXTENSIONS_NOT_CARRIED'
  | 'THEMEON_DTCG_LOSSY_IMPORT'
  | 'THEMEON_DTCG_UNRESOLVED_ALIAS'
  | 'THEMEON_DTCG_EMPTY_IMPORT'
  | 'THEMEON_DTCG_UNRECOGNIZED_VALUE'
  | 'THEMEON_DTCG_COMPOSITE_UNSUPPORTED'
  | 'THEMEON_DTCG_TYPOGRAPHY_PARTIAL'
  | 'THEMEON_DTCG_UNSAFE_KEY'
  | 'THEMEON_DTCG_UNEXPECTED_NODE'
  | 'THEMEON_DTCG_BUNDLE_RESOLVER'
  | 'THEMEON_DTCG_BUNDLE_HEURISTIC'
  | 'THEMEON_DTCG_THEME_UNKNOWN_PATH'
  | 'THEMEON_DTCG_EXPORT_UNREPRESENTABLE'
  | 'THEMEON_DTCG_EXPORT_TEXT_DEGRADED'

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
  'THEMEON_DTCG_EXTENSIONS_NOT_CARRIED',
  'THEMEON_DTCG_LOSSY_IMPORT',
  'THEMEON_DTCG_COMPOSITE_UNSUPPORTED',
  'THEMEON_DTCG_EXPORT_UNREPRESENTABLE',
  'THEMEON_DTCG_EXPORT_TEXT_DEGRADED',
  'THEMEON_DTCG_TYPOGRAPHY_PARTIAL',
])

export function isLossyDtcgDiagnostic(code: DTCGDiagnosticCode): boolean {
  return LOSSY_CODES.has(code)
}
