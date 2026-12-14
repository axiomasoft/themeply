# @themeply/vue

`useTheme()` (persist, `prefers-color-scheme`, N themes), Vue plugin, anti-FOUC script
generator.

## Main exports

| Export | What it does |
|:--|:--|
| `useTheme` | Composable: `{ preference, theme, system, isDark, set, toggle, init }`. Falls back to a module-level singleton without the plugin (not SSR-safe). |
| `themeplyPlugin` | Vue plugin — one theme state per app instance (per request in SSR), makes `useTheme()` SSR-safe. |
| `themeInitScript` (`@themeply/core/anti-fouc`, re-exported at `@themeply/vue/anti-fouc`) | Generates the shared anti-FOUC inline script. |

## Example — SSR-safe (plugin)

```ts
// main.ts / entry-server.ts
import { createApp } from 'vue'
import { themeplyPlugin } from '@themeply/vue'

const app = createApp(App)
app.use(themeplyPlugin, { themes: ['light', 'dark'], default: 'light' })
```

```vue
<!-- any component -->
<script setup lang="ts">
import { useTheme } from '@themeply/vue'
const { theme, isDark, set, toggle } = useTheme()
</script>
```

Full API & options → [`packages/vue/README.md` on GitHub](https://github.com/axiomasoft/themeply/tree/main/packages/vue#readme).

## Typed theme names (opt-in)

By default theme names are plain strings. To make `useTheme().set()`, `toggle()` and `$theme`
accept only the themes you actually have, augment `ThemeplyRegister` once, ideally deriving the
union from the theme definition:

```ts
// themeply.d.ts
import type { theme } from './theme/theme.config'

declare module '@themeply/vue' {
  interface ThemeplyRegister {
    theme: 'light' | keyof (typeof theme)['themes']
  }
}
```

`'system'` (follow the OS) is always accepted as a preference. The registry is a compile-time
contract only: persisted values are still validated at runtime against `themes`. `default`
also accepts only a registered preference (or `''` to use the system fallback). Configure
`themes` and `system` to match the registered names when using names other than `light`/`dark`.
