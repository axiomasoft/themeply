export default defineNuxtConfig({
  compatibilityDate: '2026-07-07',
  devtools: { enabled: false },
  modules: ['@themeply/nuxt'],
  themeply: {
    theme: './theme/theme.config.ts',
  },
})
