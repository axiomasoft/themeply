import { diagnosticFromUnknown, formatDiagnostics } from '@themeply/core'
import type { DiagnosticFormat } from '@themeply/core'

/** Adapter-side rendering of a thrown theme/compiler failure. Core stays presentation-free. */
export function formatThemeFailure(
  err: unknown,
  format: DiagnosticFormat = 'pretty',
  producer = '@themeply/nuxt',
): string {
  return formatDiagnostics(
    [diagnosticFromUnknown(err, { provenance: { stage: 'adapter', producer } })],
    format,
  )
}
