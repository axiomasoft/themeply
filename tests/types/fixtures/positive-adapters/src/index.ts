import { defineTheme } from '@themeon/core'
import { compileTheme } from '@themeon/core/compiler'
import { mergeOverrides, toNaive } from '@themeon/naive'
import { tailwindBridge } from '@themeon/tailwind'
import { runBuild } from '@themeon/cli'
import { THEMEON_LAYERS } from '@themeon/css'
import type { ModuleOptions } from '@themeon/nuxt'
import themeonNuxt from '@themeon/nuxt'

const { resolved } = compileTheme(defineTheme({ base: { color: { bg: { page: '#fff' }, text: '#111' } } }))
export const overrides = mergeOverrides(toNaive(resolved), {})
export const bridge = tailwindBridge(resolved)
export const layers = THEMEON_LAYERS
export const cliRunner = runBuild
export type NuxtOpts = ModuleOptions
export const nuxtModule = themeonNuxt
