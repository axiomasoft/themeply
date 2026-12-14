# Introduction

Themeply is a typed design-token pipeline for TypeScript web applications. You author palettes and
semantic roles in TypeScript, resolve them once through a deterministic compiler, and emit the exact
same token contract across static CSS, runtime theme/tenant overrides, Tailwind v4, and Naive UI.

```ts
import { defineTokens, defineTheme, resolveTheme, serializeThemeCss } from '@themeply/core'

const palette = defineTokens('color', {
  emerald: { 600: 'oklch(0.55 0.14 155)' },
  zinc: { 50: 'oklch(0.985 0 0)', 950: 'oklch(0.141 0 0)' },
})

const theme = defineTheme({
  base: {
    color: {
      bg: { page: palette.zinc[50] },
      text: palette.zinc[950],
      action: { primary: palette.emerald[600] },
    },
  },
  themes: {
    dark: {
      color: {
        bg: { page: palette.zinc[950] },
        text: palette.zinc[50],
      },
    },
  },
  schemes: { dark: 'dark' },
})

const resolved = resolveTheme(theme)
const css = serializeThemeCss(resolved) // @layer themeply.tokens { :root { ... } [data-theme="dark"] { ... } }
```

## What you get

- **Typed token authoring (`@themeply/core`).** `defineTokens()` and `defineTheme()` catch unitless
  dimensions, unknown theme patch paths, reference cycles, CSS-injection characters, and reserved
  prototype keys before CSS is emitted.
- **One resolved contract for build and runtime.** `serializeThemeCss()`, `applyTheme()`,
  `composeTenantTheme()`, `@themeply/tailwind`, and `@themeply/naive` all read the same `ResolvedTheme`
  output — variable names and values never drift between CSS and component libraries.
- **OKLCH color scales & contrast gate (`@themeply/colors`).** Generate 12-step Radix-shaped OKLCH
  light and dark scales from a single seed color and verify semantic pairs against normative WCAG 2.2 AA
  and advisory APCA `Lc`.
- **Framework wiring (`@themeply/vue`, `@themeply/nuxt`, `@themeply/vite`, `@themeply/css`).** SSR-safe
  `useTheme()`, shared anti-FOUC `<head>` initialization scripts, Vite virtual CSS with HMR, and a
  zero-`!important` `@layer` CSS foundation.
- **CLI & diagnostics (`@themeply/cli`).** `themeply init`, `build`, `check`, `inspect`, `explain`,
  `graph`, `diff`, `doctor`, `schema`, and `migrate`.

## When Themeply is not the right tool

- **Native mobile targets (Swift / Kotlin / Flutter).** Themeply targets web CSS, Tailwind v4,
  Vue/Nuxt/Vite, and JS UI libraries. If you compile tokens to iOS and Android binaries, use
  Style Dictionary.
- **Static Tailwind-only sites with one palette.** If you do not switch themes/tenants at runtime,
  do not use component-library JS overrides, and do not need automated contrast gates, Tailwind v4's
  native `@theme` block is simpler.
- **Tiny projects with a handful of CSS variables.** Five variables in `:root` need no token compiler.

See [Comparison](/comparison) for a full side-by-side matrix.

## Requirements

| Requirement | Supported |
|:--|:--|
| Node.js | `>= 22.18.0` |
| Module format | ESM-only |
| TypeScript | `>= 5.4` (`NoInfer` in public types) |
| Nuxt (optional) | `>= 4.0.0` |
| Vite (optional) | `^7 \|\| ^8` |
| Naive UI (optional) | `^2.44` + `vue ^3.5` |

Next: [Installation](/introduction/installation) or try the [Live Playground](/playground).
