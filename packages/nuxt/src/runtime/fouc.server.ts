import { defineNuxtPlugin, useRuntimeConfig } from '#app'
import { useHead } from '#imports'
import { themeInitScript } from '@themeon/core/anti-fouc'
import type { ModulePublicRuntimeConfig } from '../types'

/**
 * Per-request SSR anti-FOUC head script generator driven from `runtimeConfig.public.themeon`.
 */
export default defineNuxtPlugin({
  name: 'themeon:fouc',
  enforce: 'pre',
  setup() {
    const cfg = useRuntimeConfig().public.themeon as ModulePublicRuntimeConfig['themeon']

    useHead({
      script: [
        {
          key: 'themeon-fouc',
          innerHTML: themeInitScript({
            storageKey: cfg.storageKey,
            attribute: cfg.attribute,
            default: cfg.default,
            themes: cfg.themes,
          }),
          tagPosition: 'head',
          tagPriority: 'critical',
        },
      ],
    })
  },
})
