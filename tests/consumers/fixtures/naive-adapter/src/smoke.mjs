import { defineTheme } from '@themeply/core'
import { compileTheme } from '@themeply/core/compiler'
import { mergeOverrides, resolveResponsiveOverrides, toNaive } from '@themeply/naive'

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
const base = toNaive(resolved)
const dark = toNaive(resolved, { theme: 'dark' })
const merged = mergeOverrides(base, { common: { borderRadius: '10px' } })
const responsive = resolveResponsiveOverrides(merged, {}, [])

if (!base.common?.primaryColor || !dark.common?.bodyColor || responsive.common?.borderRadius !== '10px') {
  throw new Error('naive-adapter smoke produced incomplete overrides')
}
