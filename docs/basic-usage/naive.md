# @themeply/naive

Naive UI adapter: `toNaive(resolved)` → `GlobalThemeOverrides`.

## Main exports

| Export | What it does |
|:--|:--|
| `toNaive` | Builds a Naive UI `GlobalThemeOverrides` object from a resolved Themeply theme (with optional live `vars` overlay for tenant patches) — feed straight into `<NConfigProvider :theme-overrides>`. |
| `useNaiveTheme` | Reactive Vue composable wrapping `toNaive()` so `GlobalThemeOverrides` updates whenever active `theme`, `appearance`, or `vars` changes. |
| `mergeOverrides` | Recursive deep-merge for `GlobalThemeOverrides` layers (nested `peers`/per-component keys merge instead of being wiped by `Object.assign`). |
| `resolveResponsiveOverrides` | Folds breakpoint-scoped overrides onto a base `GlobalThemeOverrides` for the currently active breakpoints. |
| `toHex` / `deriveInteractionStates` | Color helpers built on `@themeply/colors` — converts CSS Color 4 values to hex/hex8 and derives `hover`/`pressed`/`suppl` when a theme doesn't define them explicitly. |

## Example

```vue
<script setup lang="ts">
import { NConfigProvider, darkTheme } from 'naive-ui'
import { useNaiveTheme } from '@themeply/naive'
import { useTheme } from '@themeply/vue'
import { resolved } from './theme' // resolveTheme(defineTheme(...)) at build/import time

const { theme, isDark } = useTheme()
const overrides = useNaiveTheme(resolved, { theme })
</script>

<template>
  <NConfigProvider :theme="isDark ? darkTheme : null" :theme-overrides="overrides">
    <slot />
  </NConfigProvider>
</template>
```

Naive UI does not read CSS custom properties for its theming — this is the only supported
channel, a JS `GlobalThemeOverrides` object built from the same resolved theme
`@themeply/tailwind`/`serializeThemeCss` consume.

Full API & options → [`packages/naive/README.md` on GitHub](https://github.com/axiomasoft/themeply/tree/main/packages/naive#readme).
