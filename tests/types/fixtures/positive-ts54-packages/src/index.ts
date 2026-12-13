import { defineTheme } from '@themeon/core'
import { defineTokens } from '@themeon/core/authoring'
import { compileTheme } from '@themeon/core/compiler'
import { applyTheme } from '@themeon/core/runtime'
import { fromDTCG } from '@themeon/core/dtcg'
import { applyThemePatch } from '@themeon/core/tenant'
import { resolveThemePreference, themeInitScript } from '@themeon/core/anti-fouc'
import { buildCspArtifact, buildViteManifest } from '@themeon/core/delivery'
import { checkContrast } from '@themeon/colors'
import { themeon } from '@themeon/vite'
import { toNaive } from '@themeon/naive'
import { tailwindBridge } from '@themeon/tailwind'
import { runBuild } from '@themeon/cli'
import { THEMEON_LAYERS } from '@themeon/css'

const palette = defineTokens('color', { neutral: { 900: '#111111' } })
const theme = defineTheme({
  base: { color: { bg: { page: '#fff' }, text: palette.neutral[900] } },
})
const compiled = compileTheme(theme)
const script = themeInitScript({ themes: ['light'] })

export const check = {
  compiled,
  applyTheme,
  fromDTCG,
  applyThemePatch,
  script,
  pref: resolveThemePreference({ stored: 'light', default: 'light', themes: ['light'], systemDark: false }),
  csp: buildCspArtifact({ script, storageKey: 'themeon-theme', attribute: 'data-theme' }),
  manifest: buildViteManifest({
    fingerprint: compiled.fingerprint,
    css: compiled.css,
    resolved: compiled.resolved,
    delivery: 'virtual',
  }),
  contrast: checkContrast([]),
  vite: themeon,
  naive: toNaive(compiled.resolved),
  tailwind: tailwindBridge(compiled.resolved),
  cli: runBuild,
  layers: THEMEON_LAYERS,
}
