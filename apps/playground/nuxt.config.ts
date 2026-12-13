export default defineNuxtConfig({
  compatibilityDate: '2026-07-07',
  devtools: { enabled: false },
  modules: ['@themeon/nuxt'],
  themeon: {
    theme: './theme/theme.config.ts',
  },
})
