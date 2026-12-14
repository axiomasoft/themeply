import { defineTheme } from '@themeply/core'
import { compileTheme } from '@themeply/core/compiler'
import { mergeOverrides, toNaive } from '@themeply/naive'
import { tailwindBridge } from '@themeply/tailwind'
import { runBuild } from '@themeply/cli'
import { THEMEPLY_LAYERS } from '@themeply/css'
import type { ModuleOptions } from '@themeply/nuxt'
import themeplyNuxt from '@themeply/nuxt'

const { resolved } = compileTheme(defineTheme({ base: { color: { bg: { page: '#fff' }, text: '#111' } } }))
export const overrides = mergeOverrides(toNaive(resolved), {})
export const bridge = tailwindBridge(resolved)
export const layers = THEMEPLY_LAYERS
export const cliRunner = runBuild
export type NuxtOpts = ModuleOptions
export const nuxtModule = themeplyNuxt
