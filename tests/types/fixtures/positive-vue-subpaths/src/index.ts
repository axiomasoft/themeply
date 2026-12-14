import type { UseThemeReturn } from '@themeply/vue'
import { themeplyPlugin, useTheme } from '@themeply/vue'
import { themeInitScript } from '@themeply/vue/anti-fouc'

export type ThemeReturn = UseThemeReturn
export const plugin = themeplyPlugin
export const hook = useTheme
export const script = themeInitScript
