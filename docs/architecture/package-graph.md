# Package graph

Workspace layout (`pnpm-workspace.yaml`): `packages/*`, `apps/*`, `tests/*`.

```mermaid
flowchart TB
  core["@themeply/core"]
  colors["@themeply/colors"]
  css["@themeply/css"]
  vue["@themeply/vue"]
  vite["@themeply/vite"]
  nuxt["@themeply/nuxt"]
  cli["@themeply/cli"]
  tailwind["@themeply/tailwind"]
  naive["@themeply/naive"]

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
| `@themeply/core` | — | IR, compiler, diagnostics, tenant, DTCG, browser-safe anti-fouc, Vite delivery builders |
| `@themeply/colors` | — | OKLCH scales, WCAG 2.2 AA + advisory APCA contrast gate |
| `@themeply/css` | — *(build-time devDeps: core, colors)* | Layered CSS foundation & CSP-safe `[data-themeply-switching]` transition rule |
| `@themeply/vue` | core | `useTheme`, per-app plugin, CSP-safe switching, anti-FOUC subpath re-export |
| `@themeply/vite` | core | Virtual CSS module, manifest/CSP artifacts (independent of `@themeply/vue`) |
| `@themeply/nuxt` | core, css, vue | Nuxt module + runtime bootstrap & watch updater |
| `@themeply/cli` | core, colors, tailwind | `themeply` binary (AST checks, schema, build, semantic diff) |
| `@themeply/tailwind` | core | Tailwind v4 `@theme reference` / `@theme inline` bridge |
| `@themeply/naive` | core, colors | Naive UI overrides (`toNaive`) |

Verification workspaces (`tests/integration`, `tests/consumers`, `tests/types`, `tests/stylelint-internal`) depend on built packages via packed tarballs or workspace links; they are not published.

**Owner:** `package.json` `exports` fields + `pnpm check:pack` / `pnpm check:api`.
