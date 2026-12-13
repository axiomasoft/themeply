import { createJiti } from 'jiti'
import { consola } from 'consola'
import { ThemeonError } from '@themeon/core/authoring'
import type { ThemeDefinition } from '@themeon/core/authoring'

interface ThemeModuleExports {
  default?: ThemeDefinition
  theme?: ThemeDefinition
  defaultTheme?: ThemeDefinition
}

/**
 * Loads a `theme.config.ts` at `absPath` using a fresh config-relative jiti instance
 * (`moduleCache: false`) so edited configs always reload cleanly and relative imports resolve
 * from the config directory while keeping native ESM resolution for `@themeon/*` packages.
 */
export async function loadThemeConfig(absPath: string): Promise<ThemeDefinition> {
  const jiti = createJiti(absPath, {
    moduleCache: false,
    nativeModules: ['@themeon/core', '@themeon/tailwind', '@themeon/colors'],
  })
  const mod = (await jiti.import(absPath, {})) as ThemeModuleExports
  const theme = mod.default ?? mod.theme ?? mod.defaultTheme ?? (mod as unknown as ThemeDefinition)

  if (theme == null || typeof theme !== 'object' || !('sys' in theme)) {
    consola.error(`[themeon] "${absPath}" does not export a theme (default/"theme"/"defaultTheme")`)
    throw new ThemeonError(
      'BAD_VALUE',
      `"${absPath}" does not export a ThemeDefinition (default, "theme" or "defaultTheme" export missing ".sys")`,
    )
  }

  return theme
}
