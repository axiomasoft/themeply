# @themeply/core

Token model (`ref`/`sys`/`comp`), `defineTheme`, resolver, naming engine, CSS/DTCG serializers,
runtime applier. Zero runtime deps.

Advanced seams use additive subpaths (`@themeply/core/compiler`, `./runtime`, `./dtcg`, `./tenant`, `./anti-fouc`, `./delivery`).
See [Compiler compatibility](/architecture/compiler-compatibility) and the
[architecture index](/architecture/).

## Main exports

| Export | What it does |
|:--|:--|
| `defineTokens` | Author a group of tokens (palette, scale) — leaves that reference another `Token` become `var()` chains. |
| `defineTheme` / `extendTheme` | Define a base contract + named theme patches, or immutably derive child/brand themes via `extendTheme(parent, patch)`. |
| `defineAxesTheme` / `resolveAxesTheme` / `serializeAxesCss` | Compose orthogonal axes (`mode`, `brand`, `density`, …) + sparse cross-axis `variants` without Cartesian CSS explosion. |
| `resolveTheme` | Resolve once — collapses reference chains, preserves theme-block `var()` refs, builds `dependents` map, detects cycles/collisions. |
| `compileTheme` | Staged compile (IR + CSS + fingerprint + diagnostics + validator extensions) — prefer from `@themeply/core/compiler`. |
| `serializeThemeCss` | Build channel — static CSS (`@layer`, `:root`, `[data-theme]`, optional `@property` and `colorSchemeStrategy: 'selector' | 'light-dark' | 'hybrid'`). |
| `applyTheme` / `clearTheme` / `themeVars` | Runtime channel — inline variables for theme/tenant switching without a rebuild. |
| `createSheetApplier` | Stylesheet runtime applier — updates `document.adoptedStyleSheets` inside `@layer` (falling back to `<style nonce>`). |
| `defineContract` / `validateThemeContract` / `createContractValidatorExtension` | Zero-dep `StandardSchemaV1` token/theme validation standalone or wired into `compileTheme`. |
| `toDTCG` / `fromDTCG` | Bridge to/from [DTCG 2025.10](https://www.designtokens.org/) including `Resolver` `inputs` slicing & `resolutionOrder`. |
| `applyThemePatch` / `composeTenantTheme` / `serializeThemePatch` | Multi-tenant runtime patch with combined-graph cycle checks (see [Strict-CSP SSR recipe](/recipes/strict-csp-ssr)). |

## Example

```ts
import { defineTokens, defineTheme, resolveTheme, serializeThemeCss, applyTheme, themeVars } from '@themeply/core'

const palette = defineTokens('color', {
  forest: { 600: 'oklch(0.55 0.13 155)' },
  neutral: { 0: 'oklch(0.99 0 0)', 900: 'oklch(0.15 0 0)' },
})

const theme = defineTheme({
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
})

const resolved = resolveTheme(theme, { refLayer: 'referenced' })

const css = serializeThemeCss(resolved) // static CSS for <head>
applyTheme(document.documentElement, themeVars(resolved)) // runtime channel, same names/values
```

Full API & options → [`packages/core/README.md` on GitHub](https://github.com/axiomasoft/themeply/tree/main/packages/core#readme).
