/**
 * `checkContrastPairs` — WCAG 2.2 AA (normative) + APCA (advisory) contrast checks
 * across the base theme and every named theme patch.
 */
import type { ResolvedTheme } from '@themeply/core'
import { checkThemeContrast } from '@themeply/colors'
import type { Finding } from './types'

function buildLookup(resolved: ResolvedTheme, themeName: string | undefined): Record<string, string> {
  const lookup: Record<string, string> = { ...resolved.vars }
  if (themeName !== undefined) {
    for (const token of resolved.themes[themeName] ?? []) lookup[token.varName] = token.value
  }
  return lookup
}

export function checkContrastPairs(resolved: ResolvedTheme, prefix?: string): Finding[] {
  const findings: Finding[] = []
  const themeNames: (string | undefined)[] = [undefined, ...Object.keys(resolved.themes)]

  for (const themeName of themeNames) {
    const lookup = buildLookup(resolved, themeName)
    const themeLabel = themeName ?? 'base'

    const { wcagReports, reports } = checkThemeContrast(lookup, { prefix })

    for (const report of wcagReports) {
      const label = report.pair.label ?? 'pair'
      if (report.result.status === 'indeterminate') {
        const isHardFailure = report.result.reason === 'unparseable' || report.result.reason === 'alpha_needs_base'
        findings.push({
          level: isHardFailure ? 'error' : 'warning',
          rule: 'contrast',
          code: isHardFailure ? 'THEMEPLY_CONTRAST_BAD_COLOR' : 'THEMEPLY_CONTRAST_WCAG_INDETERMINATE',
          message: `WCAG indeterminate (${report.result.reason}) for ${label} (theme ${themeLabel}): ${report.result.message}`,
        })
        continue
      }
      if (!report.result.pass) {
        findings.push({
          level: 'error',
          rule: 'contrast',
          code: 'THEMEPLY_CONTRAST_WCAG_AA',
          message:
            `WCAG 2.2 AA ${report.result.ratio.toFixed(2)}:1 < ${report.result.threshold}:1 for ${label} (theme ${themeLabel})`,
        })
      }
    }

    for (const report of reports) {
      if (!Number.isFinite(report.lc)) continue
      if (!report.pass) {
        findings.push({
          level: 'warning',
          rule: 'contrast',
          code: 'THEMEPLY_CONTRAST_APCA_ADVISORY',
          message: `APCA advisory |Lc| ${Math.abs(report.lc).toFixed(1)} < ${report.required} for ${report.pair.label} (theme ${themeLabel})`,
        })
      }
    }
  }

  return findings
}
