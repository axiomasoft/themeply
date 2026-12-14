# Comparison with other tools

Design-token tools solve different slices of the styling stack. This page compares Themeply honestly
against raw CSS variables, Tailwind v4 `@theme` alone, Style Dictionary, and TokiForge so you can
pick the right tool for your project.

## Feature matrix

✅ built in · ➖ possible with custom code · ❌ not provided

| Capability | Themeply | Style Dictionary | Tailwind `@theme` alone | Raw CSS custom properties |
|---|---|---|---|---|
| TypeScript-first typed token authoring | ✅ `defineTokens` / `defineTheme` | ➖ JSON/JS config + build scripts | ❌ CSS only | ❌ Manual |
| Dual-channel parity (build CSS + runtime applier) | ✅ `serializeThemeCss` + `applyTheme` | ❌ Build output only | ❌ Build CSS only | ➖ Manual |
| Multi-tenant runtime patch & JSON Schema policy | ✅ `composeTenantTheme` + trust levels | ❌ | ❌ | ❌ |
| OKLCH 12-step scale generator | ✅ `@themeply/colors` | ❌ | ❌ | ❌ |
| Automated WCAG 2.2 AA + APCA contrast gate | ✅ `@themeply/colors` + `themeply check` | ❌ | ❌ | ❌ |
| Tailwind v4 `@theme` bridge | ✅ `@themeply/tailwind` | ➖ Custom format | ✅ Native | ➖ Manual |
| Naive UI `GlobalThemeOverrides` adapter | ✅ `@themeply/naive` | ➖ Custom transform | ❌ | ❌ |
| Vue / Nuxt / Vite SSR + anti-FOUC wiring | ✅ `@themeply/vue`, `@themeply/nuxt`, `@themeply/vite` | ❌ | ❌ | ➖ Manual |
| DTCG 2025.10 interchange | ✅ `toDTCG` / `fromDTCG` | ✅ Native / primary format | ❌ | ❌ |
| CSS foundation (`@layer`, reset, layout primitives) | ✅ `@themeply/css` | ❌ | ⚠️ Utilities only | ❌ |
| Multi-platform mobile output (iOS Swift / Android XML) | ❌ Web / CSS / JS only | ✅ | ❌ | ❌ |

## When to choose something else

- **Native mobile apps (iOS, Android, Flutter) alongside web.** Style Dictionary is built around
  multi-platform transforms to Swift, Kotlin/XML, Compose, and CSS from one token tree. Themeply
  targets web CSS, Tailwind v4, Vue/Nuxt/Vite, and JS component libraries.
- **Pure utility-first styling with one static palette.** If you only use Tailwind v4 utilities and
  never need runtime theme/tenant switching, Naive UI overrides, or contrast gates, `@theme` in your
  CSS file is simpler and adds zero dependencies.
- **A small static site with five colors.** Five variables in `:root` and `[data-theme="dark"]` need
  no compiler or CLI.
- **Mature npm registry adoption today.** Themeply is pre-1.0 and not yet published on the public npm
  registry (`0.0.0` workspace manifests). Style Dictionary and Tailwind have years of production history.

## Where Themeply is different

- **One source of truth from TypeScript to UI library.** `resolveTheme()` compiles your tokens once;
  `serializeThemeCss()`, `@themeply/tailwind`, `@themeply/naive`, and `applyTheme()` all consume that
  exact same resolved contract. Component-library overrides never drift from CSS custom properties.
- **Fail loud by default.** Dimension unit mismatches, unknown theme patch paths, reference cycles,
  CSS-injection characters, invalid colors passed to Naive UI, and out-of-band OKLCH seeds all fail
  with typed `ThemeplyError` codes or structured diagnostics instead of falling back silently.
- **Runtime multi-tenancy without rebuilds.** Untrusted tenant branding patches are validated against
  one shared trust policy (`branding` / `extended` / `trusted`) and JSON Schema, safe for strict-CSP
  SSR apps.
- **Accessibility built into the token pipeline.** `@themeply/colors` and `themeply check` verify WCAG
  2.2 AA (normative) and APCA Lc (advisory) directly against your semantic pairs in CI.

## Costs to know about

- **Opinionated semantic pipeline.** You author tokens in TypeScript with explicit units and `ref`/`sys`
  separation rather than arbitrary untyped JSON blobs.
- **Web-focused adapters.** First-party adapters currently cover CSS custom properties, Tailwind v4,
  Vue/Nuxt/Vite, and Naive UI; other UI libraries require writing a small mapper over `ResolvedTheme`.
- **Node `>= 22.18.0` and ESM-only.** All packages are pure ESM and target modern Node and modern
  browsers (`oklch()`, `@layer`).
