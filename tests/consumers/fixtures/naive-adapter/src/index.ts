import { defineTheme } from '@themeply/core'
import { compileTheme } from '@themeply/core/compiler'
import { mergeOverrides, resolveResponsiveOverrides, toNaive } from '@themeply/naive'
import type { GlobalThemeOverrides } from 'naive-ui'

const def = defineTheme({
  base: {
    color: {
      bg: { page: '#ffffff', surface: '#f8fafc', elevated: '#ffffff' },
      text: '#0f172a',
      action: { primary: '#19724d' },
    },
    radius: { md: '6px' },
  },
  themes: {
    dark: {
      color: {
        bg: { page: '#09090b', surface: '#18181b', elevated: '#27272a' },
        text: '#f8fafc',
      },
    },
  },
  schemes: { base: 'light', dark: 'dark' },
})

const { resolved } = compileTheme(def)
const light: GlobalThemeOverrides = toNaive(resolved)
const merged: GlobalThemeOverrides = mergeOverrides(light, { common: { borderRadius: '8px' } })
export const responsive: GlobalThemeOverrides = resolveResponsiveOverrides(merged, {}, [])
