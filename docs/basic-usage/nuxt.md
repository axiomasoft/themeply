# @themeply/nuxt

Nuxt module: CSS push, `useTheme()` auto-import, anti-FOUC head script, theme codegen + dev
watcher.

## Main exports

| Export | What it does |
|:--|:--|
| default export | The Nuxt module itself — register via `modules: ['@themeply/nuxt']`, configure under the `themeply` key (`ModuleOptions`). |
| `ModuleOptions` (type) | `css`/`storageKey`/`default`/`themes`/`schemes`/`attribute`/`fouc`/`theme`/`tokensDir`/`resolve`/`serialize`/`extensions` — supports dark-base `deriveThemeMeta`, custom `lightTheme`/`darkTheme` schemes, and single-flight dev HMR watching. |
| `useTheme` | Auto-imported in every component — no manual import needed (module wires `addImports`). |

## Example

```ts
// nuxt.config.ts
export default defineNuxtConfig({
  modules: ['@themeply/nuxt'],
  themeply: {
    themes: ['light', 'dark'],
    // `default` is optional — it defaults to 'system' (follow the OS preference).
  },
})
```

```vue
<!-- any component, useTheme is auto-imported -->
<script setup lang="ts">
const theme = useTheme()
</script>

<template>
  <button v-for="p in ['light', 'dark', 'system']" :key="p" @click="theme.set(p)">
    {{ p }}{{ theme.preference.value === p ? ' ✓' : '' }}
  </button>
  <p>Applied: {{ theme.theme.value }}</p>
</template>
```

The module pushes `@themeply/css/tokens.css` + `@themeply/css/index.css` into `nuxt.options.css`,
registers a critical anti-FOUC script in `<head>`, and bootstraps a per-request `themeplyPlugin`.

Full API & options → [`packages/nuxt/README.md` on GitHub](https://github.com/axiomasoft/themeply/tree/main/packages/nuxt#readme).
