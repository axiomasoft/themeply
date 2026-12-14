# Themeply

Typed design-token pipeline: TypeScript tokens → CSS custom properties (build + runtime) →
Tailwind v4 & UI-library adapters (Naive UI first) + CSS foundation (`@layer`, reset, layout primitives).

**Status:** pre-1.0 — packages are **not published on the public npm registry yet**. Release plumbing
(Changesets, `release.yml`, pack contract) is in place; workspace manifests stay at **`0.0.0`**
until the first `changeset version` / publish. Install from git or workspace links until then.

**Documentation & Live Playground:** https://axiomasoft.github.io/themeply/

**Architecture (durable):** [`docs/architecture/`](docs/architecture/index.md) — compiler
map, package graph, machine contracts, ADR index. Drift gate: `pnpm check:docs-architecture`.

**Roadmap:** [`ROADMAP.md`](ROADMAP.md) — trigger-gated future ideas, not yet designed or built.

**TypeScript consumers:** TypeScript 5.4 or newer is required (`NoInfer` in the public types).
The packed compatibility matrix checks 5.4.5 with library checking enabled.

## Packages

| Package | What it does |
|:--|:--|
| `@themeply/core` | Token model (`ref`/`sys`/`comp`), `defineTheme` / `extendTheme`, multi-axis themes (`defineAxesTheme`), resolver, naming engine, CSS (`@property` / `light-dark()`) / DTCG 2025.10 serializers, Constructable Stylesheet applier (`createSheetApplier`), `StandardSchemaV1` contracts, multi-tenant patches. Zero runtime deps. |
| `@themeply/css` | CSS foundation: `@layer` cascade, reset, base typography, layout composition, component skeletons. |
| `@themeply/colors` | Seed → 12-step OKLCH scales (`seedPolicy: 'preserve'`), WCAG 2.2 AA/AAA + APCA contrast gate, OKLCH remediation (`solveOnColor` / `ensureContrast` / `remediateThemeLookup`), full palette synthesis, and linear-sRGB CVD simulation (`colorjs.io/fn`). Zero `@themeply/*` runtime deps. |
| `@themeply/vue` | `useTheme()` (persist, `prefers-color-scheme`, N themes, View Transitions & bfcache sync, CSP-safe switching), Vue plugin, SSR cookie & Client Hints helpers, anti-FOUC re-export. |
| `@themeply/nuxt` | Nuxt module: CSS push, `useTheme()` auto-import, anti-FOUC head script, custom scheme meta derivation, theme codegen + single-flight dev watcher, compiler `extensions`. |
| `@themeply/vite` | Vite plugin: `virtual:themeply.css` with HMR, file delivery, manifest & optional CSP/anti-FOUC auto-injection, compiler `extensions` (no `@themeply/vue` dependency). |
| `@themeply/naive` | Naive UI adapter: `toNaive(resolved, { vars })` and reactive `useNaiveTheme()` → `GlobalThemeOverrides`. |
| `@themeply/tailwind` | Tailwind v4 bridge: `@theme reference` / `@theme inline`, `themeAttribute`, and multi-axis `@custom-variant` directives. |
| `@themeply/cli` | CLI package (`themeply` bin): `init` / `build` / `check` (CSS AST + architecture) / `schema` / `inspect` / `explain` / `graph` / `diff` / `doctor` / `migrate` / `mcp`. |

- `apps/playground` — Nuxt smoke-consumer wiring `@themeply/nuxt` end to end.

## Commands

```sh
pnpm install
pnpm build
pnpm test
pnpm test:coverage
pnpm check:manifests
pnpm typecheck
pnpm lint
pnpm check:pack
pnpm check:docs-architecture
pnpm docs:build
```

MIT.
