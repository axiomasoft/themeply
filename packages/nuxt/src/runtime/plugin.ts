import { defineNuxtPlugin, useRuntimeConfig } from '#app'
import { themeplyPlugin, useTheme } from '@themeply/vue'
import type { UseThemeOptions } from '@themeply/vue'

/**
 * Installs per-app (`themeplyPlugin`) state and schedules client `init()` cleanly at `app:mounted`
 * so SSR markup and post-mount client state stay hydration-safe.
 */
export default defineNuxtPlugin({
  name: 'themeply',
  enforce: 'pre',
  setup(nuxtApp) {
    const cfg = useRuntimeConfig().public.themeply as UseThemeOptions

    nuxtApp.vueApp.use(themeplyPlugin, cfg)

    if (import.meta.client) {
      nuxtApp.hook('app:mounted', () => {
        nuxtApp.vueApp.runWithContext(() => {
          useTheme().init()
        })
      })
    }
  },
})
