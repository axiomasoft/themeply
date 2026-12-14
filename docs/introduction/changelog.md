# Changelog

All `@themeply/*` packages are **pre-1.0**. Release automation (Changesets + `release.yml`) is wired
in the repository, and no version has been published to npm yet (`version: "0.0.0"` is the Changesets
placeholder until the first `changeset version` / publish).

Changes queued before the initial release are tracked in `.changeset/*.md`.

## Highlights in the pre-1.0 pipeline

- **Core compiler & DTCG 2025.10:** IR model, $O(N)$ DTCG Resolver 2025.10 import with `inputs` and `resolutionOrder`, `extendTheme` inheritance, multi-axis themes (`defineAxesTheme` / `resolveAxesTheme` / `serializeAxesCss`), `createSheetApplier()` (`adoptedStyleSheets` + `<style nonce>` fallback), `StandardSchemaV1` contract validation (`defineContract`), `colorSchemeStrategy: 'selector' | 'light-dark' | 'hybrid'`, cross-graph cycle checks in tenant patches, and `@property` system-keyword guards.
- **Colors, remediation & CVD:** Single `colorjs.io/fn` engine (removed `culori`), 12-step OKLCH scales with `seedPolicy: 'preserve'`, WCAG 2.2 AA & AAA normative gate + advisory APCA `Lc`, OKLCH foreground solver (`solveOnColor`, `ensureContrast`, `remediateThemeLookup`), full `generateThemePalette()`, and Machado 2009 linear-sRGB CVD simulation & distinguishability checks (`simulateCvd`, `deltaEOk`, `checkCvdDistinguishability`).
- **CSS & Tailwind v4:** Zero-`!important` layered CSS foundation (`@themeply/css`, multi-theme contrast build check) and `@theme reference` / `@theme inline` bridge with `themeAttribute`, `axisVariants` `@custom-variant` directives, and layer preambles (`@themeply/tailwind`).
- **Adapters & runtime:** Naive UI `toNaive()` with live `vars` overlay and reactive `useNaiveTheme()` composable (`@themeply/naive`); `useTheme()` with View Transitions (`transition: 'view-transition'`), `pageshow` bfcache sync, and SSR cookie / Client Hint helpers (`createCookieStorage`, `parseThemeFromCookieHeader`, `parseClientHintColorScheme`) (`@themeply/vue`); Vite `extensions` passthrough & automatic anti-FOUC derivation (`@themeply/vite`); Nuxt `extensions` passthrough, dark-base meta derivation, and single-flight watcher (`@themeply/nuxt`).
- **CLI & quality gates:** `init`, `build`, CSS AST-backed `check` (with `--strict-fallbacks`, `--sys-no-literal`, `--no-primitive-in-components`), `schema`, `inspect`, `explain`, `graph`, `diff`, `doctor`, `migrate`, and `mcp` (JSON-RPC 2.0 stdio MCP server).

Full commit history is on [GitHub](https://github.com/axiomasoft/themeply/commits/main).
