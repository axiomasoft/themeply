# @themeply/vite

Vite plugin: `virtual:themeply.css` with HMR, optional anti-FOUC injection — for Laravel/plain
projects.

## Main exports

| Export | What it does |
|:--|:--|
| `themeply` | Creates the Vite plugin: `virtual:themeply.css` module + `addWatchFile`/`hotUpdate`-based HMR + automatic anti-FOUC metadata derivation into `index.html`. |
| `ThemeplyViteOptions` (type) | `theme`/`tokensFiles`/`resolve`/`serialize`/`extensions`/`aliasesCacheKey`/`virtualId`/`cssImport`/`injectFouc`/`artifacts`. |

## Example

```ts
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

```ts
// src/main.ts
import 'virtual:themeply.css'
import '@themeply/css/index.css'
```

The only supported connection is a JS/TS import — **not** a CSS `@import` (see the package
README for why). For Nuxt use [`@themeply/nuxt`](/basic-usage/nuxt) instead.

Full API & options → [`packages/vite/README.md` on GitHub](https://github.com/axiomasoft/themeply/tree/main/packages/vite#readme).
