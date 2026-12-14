import { createJiti } from 'jiti'
import { consola } from 'consola'
import { ThemeplyError } from '@themeply/core/authoring'
import type { ThemeDefinition } from '@themeply/core/authoring'

interface ThemeModuleExports {
  default?: ThemeDefinition
  theme?: ThemeDefinition
  defaultTheme?: ThemeDefinition
}

/**
 * Loads a `theme.config.ts` at `absPath` using a fresh config-relative jiti instance
 * (`moduleCache: false`) so edited configs always reload cleanly and relative imports resolve
 * from the config directory while keeping native ESM resolution for `@themeply/*` packages.
 */
export async function loadThemeConfig(absPath: string): Promise<ThemeDefinition> {
  const jiti = createJiti(absPath, {
    moduleCache: false,
    nativeModules: ['@themeply/core', '@themeply/tailwind', '@themeply/colors'],
  })
  const mod = (await jiti.import(absPath, {})) as ThemeModuleExports
  const theme = mod.default ?? mod.theme ?? mod.defaultTheme ?? (mod as unknown as ThemeDefinition)

  if (theme == null || typeof theme !== 'object' || !('sys' in theme)) {
    consola.error(`[themeply] "${absPath}" does not export a theme (default/"theme"/"defaultTheme")`)
    throw new ThemeplyError(
      'BAD_VALUE',
      `"${absPath}" does not export a ThemeDefinition (default, "theme" or "defaultTheme" export missing ".sys")`,
    )
  }

  return theme
}
