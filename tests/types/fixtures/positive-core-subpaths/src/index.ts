import { defineTheme, resolveTheme } from '@themeply/core'
import { defineTheme as defineAuthoring } from '@themeply/core/authoring'
import { compileTheme } from '@themeply/core/compiler'
import { applyTheme } from '@themeply/core/runtime'
import { fromDTCG } from '@themeply/core/dtcg'
import { tenantThemeSchema } from '@themeply/core/tenant'
import { resolveThemePreference, themeInitScript } from '@themeply/core/anti-fouc'
import { buildCspArtifact, buildViteManifest } from '@themeply/core/delivery'

const theme = defineTheme({
  base: { color: { fg: 'oklch(0.2 0.02 250)' } },
})

export const smoke = {
  defineAuthoring,
  compileTheme,
  applyTheme,
  fromDTCG,
  tenantThemeSchema,
  themeInitScript,
  resolveThemePreference,
  buildCspArtifact,
  buildViteManifest,
  resolved: resolveTheme(theme),
}
