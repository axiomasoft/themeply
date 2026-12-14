import { defineTheme } from '@themeply/core'
import { compileTheme } from '@themeply/core/compiler'
import { fromDTCG } from '@themeply/core/dtcg'
import { resolveThemePreference, themeInitScript } from '@themeply/core/anti-fouc'
import { buildCspArtifact, buildViteManifest } from '@themeply/core/delivery'

export function roundTrip() {
  const theme = defineTheme({
    base: { color: { action: { primary: 'oklch(0.5 0.1 250)' } } },
  })
  const compiled = compileTheme(theme)
  const dtcg = fromDTCG({ color: { action: { primary: { $value: '#3366cc', $type: 'color' } } } })
  const script = themeInitScript({ themes: ['light'] })
  const csp = buildCspArtifact({ script, storageKey: 'themeply-theme', attribute: 'data-theme' })
  const pref = resolveThemePreference({ stored: 'light', default: 'light', themes: ['light'], systemDark: false })
  const manifest = buildViteManifest({
    fingerprint: compiled.fingerprint,
    css: compiled.css,
    resolved: compiled.resolved,
    delivery: 'virtual',
  })
  return { resolved: compiled.resolved, dtcg, csp, pref, manifest }
}
