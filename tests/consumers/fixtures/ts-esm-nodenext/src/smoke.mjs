import { defineTheme } from '@themeply/core'
import { compileTheme } from '@themeply/core/compiler'
import { resolveThemePreference, themeInitScript } from '@themeply/core/anti-fouc'
import { buildCspArtifact, buildViteManifest } from '@themeply/core/delivery'

const theme = defineTheme({
  base: { color: { bg: { page: 'oklch(1 0 0)' } } },
})
const compiled = compileTheme(theme)
if (!compiled.css.includes('--color-bg-page')) {
  throw new Error('expected resolved token in CSS output')
}
const script = themeInitScript({ themes: ['light', 'dark'] })
const csp = buildCspArtifact({ script, storageKey: 'themeply-theme', attribute: 'data-theme' })
const pref = resolveThemePreference({
  stored: 'dark',
  default: 'light',
  themes: ['light', 'dark'],
  systemDark: false,
})
const manifest = buildViteManifest({
  fingerprint: compiled.fingerprint,
  css: compiled.css,
  resolved: compiled.resolved,
  delivery: 'file',
  cssRelativePath: 'tokens.css',
})
if (!csp.script.directive.startsWith("'sha256-") || pref.theme !== 'dark' || manifest.schemaVersion !== 1) {
  throw new Error('invalid anti-fouc / delivery runtime output')
}
