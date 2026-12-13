import { defineNuxtPlugin, useRuntimeConfig } from '#app'
import { themeonPlugin, useTheme } from '@themeon/vue'
import type { UseThemeOptions } from '@themeon/vue'

/**
 * Installs per-app (`themeonPlugin`) state and schedules client `init()` cleanly at `app:mounted`
 * so SSR markup and post-mount client state stay hydration-safe.
 */
export default defineNuxtPlugin({
  name: 'themeon',
  enforce: 'pre',
  setup(nuxtApp) {
    const cfg = useRuntimeConfig().public.themeon as UseThemeOptions

    nuxtApp.vueApp.use(themeonPlugin, cfg)

    if (import.meta.client) {
      nuxtApp.hook('app:mounted', () => {
        nuxtApp.vueApp.runWithContext(() => {
          useTheme().init()
        })
      })
    }
  },
})
