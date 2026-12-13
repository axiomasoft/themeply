import { defineTheme } from '@themeon/core'
import { compileTheme } from '@themeon/core/compiler'
import { resolveThemePreference, themeInitScript } from '@themeon/core/anti-fouc'
import { buildCspArtifact, buildViteManifest } from '@themeon/core/delivery'
import type { ThemeDefinition } from '@themeon/core/authoring'

export function sampleTheme(): ThemeDefinition {
  return defineTheme({
    base: { color: { bg: { page: 'oklch(1 0 0)' } } },
  })
}

export function compileSample(theme: ThemeDefinition): string {
  const compiled = compileTheme(theme)
  const resolvedPref = resolveThemePreference({
    stored: 'light',
    default: 'light',
    themes: ['light', 'dark'],
    systemDark: false,
  })
  const script = themeInitScript({ themes: ['light', 'dark'], default: resolvedPref.theme })
  const csp = buildCspArtifact({ script, storageKey: 'themeon-theme', attribute: 'data-theme' })
  const manifest = buildViteManifest({
    fingerprint: compiled.fingerprint,
    css: compiled.css,
    resolved: compiled.resolved,
    delivery: 'virtual',
  })
  if (!csp.script.directive.startsWith("'sha256-") || manifest.schemaVersion !== 1) {
    throw new Error('invalid delivery metadata')
  }
  return compiled.css
}
