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
| `@themeply/core` | Token model (`ref`/`sys`/`comp`), `defineTheme`, resolver, naming engine, CSS/DTCG serializers, runtime applier, multi-tenant patches. Zero runtime deps. |
| `@themeply/css` | CSS foundation: `@layer` cascade, reset, base typography, layout composition, component skeletons. |
| `@themeply/colors` | Seed → 12-step OKLCH scales + WCAG 2.2 AA and advisory APCA contrast gate. Zero `@themeply/*` runtime deps. |
| `@themeply/vue` | `useTheme()` (persist, `prefers-color-scheme`, N themes, CSP-safe switching), Vue plugin, anti-FOUC re-export. |
| `@themeply/nuxt` | Nuxt module: CSS push, `useTheme()` auto-import, anti-FOUC head script, theme codegen + dev watcher. |
| `@themeply/vite` | Vite plugin: `virtual:themeply.css` with HMR, file delivery, manifest & optional CSP/anti-FOUC injection (no `@themeply/vue` dependency). |
| `@themeply/naive` | Naive UI adapter: `toNaive(resolved)` → `GlobalThemeOverrides`. |
| `@themeply/tailwind` | Tailwind v4 bridge: `@theme reference` / `@theme inline` so `[data-theme]` swaps reach generated utilities. |
| `@themeply/cli` | CLI package (`themeply` bin): `init` / `build` / `check` / `schema` / `inspect` / `explain` / `graph` / `diff` / `doctor` / `migrate`. |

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
