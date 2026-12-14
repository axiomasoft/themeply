# Quick Start

Every target follows the same three steps — **Define** a theme with `@themeply/core`, **Build**
it into CSS (via the CLI or a bundler plugin), and **Consume** the result. Pick your stack below.

::: code-group

```ts [Vue — 1. Define]
// theme/theme.config.ts
import { defineTokens, defineTheme } from '@themeply/core'

const palette = defineTokens('color', {
  forest: { 600: 'oklch(0.55 0.13 155)', 500: 'oklch(0.62 0.15 155)' },
  neutral: { 0: 'oklch(0.99 0 0)', 900: 'oklch(0.15 0 0)' },
})

export default defineTheme({
  base: {
    color: {
      bg: { page: palette.neutral[0] },
      text: palette.neutral[900],
      action: { primary: palette.forest[600], primaryHover: palette.forest[500] },
    },
    space: { 4: '1rem' },
    text: { '2xl': { size: '1.5rem', lineHeight: 1.33 } },
  },
  themes: {
    dark: {
      color: {
        bg: { page: palette.neutral[900] },
        text: palette.neutral[0],
      },
    },
  },
  schemes: { dark: 'dark' },
})
```

```sh [Vue — 2. Build]
npx themeply build
# compiles theme/theme.config.ts → tokens.css
# pass --tailwind ./theme-bridge.css to also emit a Tailwind v4 @theme bridge
```

```ts [Vue — 3. Consume]
import { onMounted } from 'vue'
import { useTheme } from '@themeply/vue'

const { theme, isDark, set, toggle, init } = useTheme({ themes: ['light', 'dark'] })
onMounted(() => init())
```

```ts [Nuxt — 1. Define]
// theme.config.ts
import { defineTheme } from '@themeply/core'

export default defineTheme({
  base: {
    color: {
      bg: { page: '#ffffff' },
      text: '#111827',
      action: { primary: 'oklch(0.55 0.13 155)' },
    },
  },
  themes: {
    dark: {
      color: { bg: { page: '#09090b' }, text: '#fafafa' },
    },
  },
  schemes: { dark: 'dark' },
})
```

```ts [Nuxt — 2. Build]
// nuxt.config.ts — generates tokens.css, injects anti-FOUC script, and watches tokensDir in dev
export default defineNuxtConfig({
  modules: ['@themeply/nuxt'],
  themeply: {
    theme: './theme.config.ts',
    themes: ['light', 'dark'],
  },
})
```

```vue [Nuxt — 3. Consume]
<!-- any component — useTheme is auto-imported -->
<script setup lang="ts">
const { theme, isDark, toggle } = useTheme()
</script>

<template>
  <button @click="toggle()">Theme: {{ theme }} ({{ isDark ? 'dark' : 'light' }})</button>
</template>
```

```ts [Vite — 1. Define]
// theme.config.ts
import { defineTokens, defineTheme } from '@themeply/core'

const palette = defineTokens('color', {
  forest: { 600: 'oklch(0.55 0.13 155)' },
  neutral: { 0: 'oklch(0.99 0 0)', 900: 'oklch(0.15 0 0)' },
})

export const theme = defineTheme({
  base: {
    color: {
      bg: { page: palette.neutral[0] },
      action: { primary: palette.forest[600] },
    },
    space: { 4: '1rem' },
    text: { '2xl': { size: '1.5rem', lineHeight: 1.33 } },
  },
  themes: {
    dark: { color: { bg: { page: palette.neutral[900] } } },
  },
  schemes: { dark: 'dark' },
})
```

```ts [Vite — 2. Build]
// vite.config.ts
import { defineConfig } from 'vite'
import { themeply } from '@themeply/vite'
import { theme } from './theme.config'

export default defineConfig({
  plugins: [
    themeply({
      theme,
      tokensFiles: ['./theme.config.ts'],
      injectFouc: true, // inserts the anti-FOUC script into index.html
    }),
  ],
})
```

```ts [Vite — 3. Consume]
// src/main.ts
import 'virtual:themeply.css'
import '@themeply/css/index.css'
```

```js [Laravel + Vite]
// vite.config.js
import laravel from 'laravel-vite-plugin'
import { defineConfig } from 'vite'
import { themeply } from '@themeply/vite'
import { theme } from './resources/theme.config'

export default defineConfig({
  plugins: [
    laravel({ input: ['resources/css/app.css', 'resources/js/app.js'] }),
    themeply({ theme, tokensFiles: ['./resources/theme.config.ts'], injectFouc: true }),
  ],
})

// resources/js/app.js
// import 'virtual:themeply.css'
```

:::

**Do not** add `@import 'virtual:themeply.css'` inside a CSS file — Vite virtual modules must be
imported from JS/TS (`import 'virtual:themeply.css'`). For pure-Blade CSS imports without JS entry
points, use the `cssImport` / `cssOut` options covered in the [Laravel + Vite recipe](/recipes/laravel-vite)
and [`@themeply/vite` guide](/basic-usage/vite).

Next: explore the [Token model](/concepts/token-model) or experiment in the [Live Playground](/playground).
