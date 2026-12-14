import { defineTheme } from '@themeply/core'
import { defineTokens } from '@themeply/core/authoring'
import { compileTheme } from '@themeply/core/compiler'
import { applyTheme } from '@themeply/core/runtime'
import { fromDTCG } from '@themeply/core/dtcg'
import { applyThemePatch } from '@themeply/core/tenant'
import { resolveThemePreference, themeInitScript } from '@themeply/core/anti-fouc'
import { buildCspArtifact, buildViteManifest } from '@themeply/core/delivery'
import { checkContrast } from '@themeply/colors'
import { themeply } from '@themeply/vite'
import { toNaive } from '@themeply/naive'
import { tailwindBridge } from '@themeply/tailwind'
import { runBuild } from '@themeply/cli'
import { THEMEPLY_LAYERS } from '@themeply/css'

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
  csp: buildCspArtifact({ script, storageKey: 'themeply-theme', attribute: 'data-theme' }),
  manifest: buildViteManifest({
    fingerprint: compiled.fingerprint,
    css: compiled.css,
    resolved: compiled.resolved,
    delivery: 'virtual',
  }),
  contrast: checkContrast([]),
  vite: themeply,
  naive: toNaive(compiled.resolved),
  tailwind: tailwindBridge(compiled.resolved),
  cli: runBuild,
  layers: THEMEPLY_LAYERS,
}
