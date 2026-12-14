---
layout: home

hero:
  name: Themeply
  text: Typed design tokens, from TypeScript to UI adapters
  tagline: Author tokens once, compile to CSS custom properties and Tailwind v4, verify WCAG 2.2 + APCA contrast, and drive component libraries without drift.
  image:
    src: /logo.svg
    alt: Themeply
  actions:
    - theme: brand
      text: Get started
      link: /introduction/why-themeply
    - theme: alt
      text: Live playground
      link: /playground
    - theme: alt
      text: Quick start
      link: /introduction/quick-start
    - theme: alt
      text: Comparison
      link: /comparison

features:
  - title: Typed token pipeline
    details: Author themes and extensions (@themeply/core) with defineTheme, extendTheme, and multi-axis defineAxesTheme. Reference cycles, StandardSchemaV1 contract violations, and unsafe CSS fail loud at compile time.
  - title: Dual-channel & light-dark() parity
    details: serializeThemeCss() emits selector or CSS light-dark() / @property rules, while createSheetApplier() (adoptedStyleSheets), applyTheme(), and composeTenantTheme() patch themes and tenants at runtime.
  - title: OKLCH scales, remediation & CVD
    details: "@themeply/colors generates 12-step OKLCH scales (including seedPolicy: 'preserve'), auto-remediates failing contrast for WCAG 2.2 AA/AAA + APCA, synthesizes complete palettes, and checks CVD distinguishability."
  - title: Tailwind v4 & Naive UI adapters
    details: "@themeply/tailwind bridges canonical namespaces plus multi-axis @custom-variants. @themeply/naive provides toNaive() with live tenant vars overlays and reactive useNaiveTheme()."
  - title: Vue, Nuxt, Vite, SSR & anti-FOUC
    details: Shared anti-FOUC <head> scripts, View Transitions, bfcache pageshow sync, SSR cookie + Sec-CH-Prefers-Color-Scheme helpers, Nuxt dark-base detection, and virtual:themeply.css HMR.
  - title: CLI, MCP & DTCG 2025.10
    details: Build CSS/Tailwind artifacts, run CSS AST lint & architecture checks, exchange DTCG 2025.10 Resolver bundles with inputs/resolutionOrder, and expose tokens to AI agents via themeply mcp.
---

## One theme, three steps

::: code-group

```ts [1. Define (theme.config.ts)]
import { defineTokens, defineTheme } from '@themeply/core'

const palette = defineTokens('color', {
  forest: { 600: 'oklch(0.55 0.13 155)', 500: 'oklch(0.62 0.15 155)' },
  neutral: { 0: 'oklch(0.99 0 0)', 900: 'oklch(0.15 0 0)' },
})

export const theme = defineTheme({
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

```sh [2. Build & check]
themeply build
# compiles theme/theme.config.ts → tokens.css

themeply check
# verifies token coverage, WCAG 2.2 AA + APCA contrast, and hardcoded literals
```

```ts [3. Consume — Vue / Tailwind / Naive]
import { resolveTheme } from '@themeply/core'
import { useTheme } from '@themeply/vue'
import { toNaive } from '@themeply/naive'
import { tailwindBridge } from '@themeply/tailwind'
import { theme } from './theme.config'

const resolved = resolveTheme(theme)
const { theme: activeTheme, toggle } = useTheme({ themes: ['light', 'dark'] })
const naiveOverrides = toNaive(resolved, { theme: activeTheme.value === 'dark' ? 'dark' : undefined })
const tailwindCss = tailwindBridge(resolved, { darkVariant: true })
```

:::

Try it directly in your browser in the [Live Playground](/playground), or compare trade-offs in the [Comparison](/comparison).
