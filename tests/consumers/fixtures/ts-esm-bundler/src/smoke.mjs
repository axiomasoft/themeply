import { defineTheme } from '@themeply/core'
import { compileTheme } from '@themeply/core/compiler'
import { fromDTCG } from '@themeply/core/dtcg'
import { resolveThemePreference, themeInitScript } from '@themeply/core/anti-fouc'
import { buildCspArtifact, buildViteManifest } from '@themeply/core/delivery'

const theme = defineTheme({
  base: { color: { action: { primary: 'oklch(0.5 0.1 250)' } } },
})
const compiled = compileTheme(theme)
if (!compiled.resolved.vars['--color-action-primary']) {
  throw new Error('missing resolved var')
}

const dtcg = fromDTCG({
  color: { action: { primary: { $value: '#3366cc', $type: 'color' } } },
})
if (!dtcg.definition) {
  throw new Error('expected DTCG import to yield definition')
}

const script = themeInitScript({ themes: ['light', 'dark'] })
const csp = buildCspArtifact({ script, storageKey: 'themeply-theme', attribute: 'data-theme' })
if (!csp.script.directive.startsWith("'sha256-")) {
  throw new Error('expected sha256 CSP directive')
}
const pref = resolveThemePreference({
  stored: 'bad',
  default: 'light',
  themes: ['light', 'dark'],
  systemDark: false,
})
const manifest = buildViteManifest({
  fingerprint: compiled.fingerprint,
  css: compiled.css,
  resolved: compiled.resolved,
  delivery: 'virtual',
})
if (pref.theme !== 'light' || manifest.schemaVersion !== 1) {
  throw new Error('expected resolveThemePreference fallback to light')
}
