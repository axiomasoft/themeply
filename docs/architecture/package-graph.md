# Package graph

Workspace layout (`pnpm-workspace.yaml`): `packages/*`, `apps/*`, `tests/*`.

```mermaid
flowchart TB
  core["@themeon/core"]
  colors["@themeon/colors"]
  css["@themeon/css"]
  vue["@themeon/vue"]
  vite["@themeon/vite"]
  nuxt["@themeon/nuxt"]
  cli["@themeon/cli"]
  tailwind["@themeon/tailwind"]
  naive["@themeon/naive"]

  vue --> core
  vite --> core
  nuxt --> core
  nuxt --> css
  nuxt --> vue
  cli --> core
  cli --> colors
  cli --> tailwind
  tailwind --> core
  naive --> core
  naive --> colors
```

## Roles

| Package | Depends on | Delivers |
|:--|:--|:--|
| `@themeon/core` | — | IR, compiler, diagnostics, tenant, DTCG, browser-safe anti-fouc, Vite delivery builders |
| `@themeon/colors` | — | OKLCH scales, WCAG 2.2 AA + advisory APCA contrast gate |
| `@themeon/css` | — *(build-time devDeps: core, colors)* | Layered CSS foundation & CSP-safe `[data-themeon-switching]` transition rule |
| `@themeon/vue` | core | `useTheme`, per-app plugin, CSP-safe switching, anti-FOUC subpath re-export |
| `@themeon/vite` | core | Virtual CSS module, manifest/CSP artifacts (independent of `@themeon/vue`) |
| `@themeon/nuxt` | core, css, vue | Nuxt module + runtime bootstrap & watch updater |
| `@themeon/cli` | core, colors, tailwind | `themeon` binary (AST checks, schema, build, semantic diff) |
| `@themeon/tailwind` | core | Tailwind v4 `@theme reference` / `@theme inline` bridge |
| `@themeon/naive` | core, colors | Naive UI overrides (`toNaive`) |

Verification workspaces (`tests/integration`, `tests/consumers`, `tests/types`, `tests/stylelint-internal`) depend on built packages via packed tarballs or workspace links; they are not published.

**Owner:** `package.json` `exports` fields + `pnpm check:pack` / `pnpm check:api`.
