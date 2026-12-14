import { defineNuxtPlugin, useRuntimeConfig } from '#app'
import { useHead } from '#imports'
import { themeInitScript } from '@themeply/core/anti-fouc'
import type { ModulePublicRuntimeConfig } from '../types'

/**
 * Per-request SSR anti-FOUC head script generator driven from `runtimeConfig.public.themeply`.
 */
export default defineNuxtPlugin({
  name: 'themeply:fouc',
  enforce: 'pre',
  setup() {
    const cfg = useRuntimeConfig().public.themeply as ModulePublicRuntimeConfig['themeply']

    useHead({
      script: [
        {
          key: 'themeply-fouc',
          innerHTML: themeInitScript({
            storageKey: cfg.storageKey,
            attribute: cfg.attribute,
            default: cfg.default,
            themes: cfg.themes,
            ...(cfg.darkTheme !== undefined ? { darkTheme: cfg.darkTheme } : {}),
            ...(cfg.lightTheme !== undefined ? { lightTheme: cfg.lightTheme } : {}),
          }),
          tagPosition: 'head',
          tagPriority: 'critical',
        },
      ],
    })
  },
})
