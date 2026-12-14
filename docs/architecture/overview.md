# Architecture overview

Themeply compiles typed theme definitions into CSS custom properties and adapter-facing
structures. One canonical compile path feeds CLI, Vite, Nuxt, and conformance tests.

## Pipeline

```
defineTokens / defineTheme          fromDTCG (allowLossy default false)
        \                              /
         v                            v
              ThemeDefinition (frozen)
                        |
            normalizeDsl / IR document
                        |
                        v
                  compileTheme
         (graph, resolve, serialize, fingerprint)
                        |
          +-------------+-------------+
          v             v             v
    ResolvedTheme      CSS      diagnostics[]
          |             |
          v             v
   adapters/runtime   static CSS + Vite manifest (.themeply/)
```

DTCG is interchange only (D2). Tenant JSON patches use a separate security envelope
(`docs/architecture/security-model.md`), not the IR authoring path.

## Public surfaces

| Surface | Import | Use when |
|:--|:--|:--|
| Root | `@themeply/core` | App theme config, resolve, serialize |
| Authoring | `@themeply/core/authoring` | `defineTheme`, `defineTokens`, naming helpers |
| Compiler | `@themeply/core/compiler` | Browser-safe `compileTheme`, `buildGraph`, diagnostics |
| Delivery | `@themeply/core/delivery` | Node artifact builders (`buildViteManifest`, `buildCspArtifact`) |
| Runtime | `@themeply/core/runtime` | `applyTheme`, `clearTheme` in the browser |
| Anti-FOUC | `@themeply/core/anti-fouc` | Pure zero-dep `themeInitScript` + `resolveThemePreference` |
| DTCG | `@themeply/core/dtcg` | Import/export design-token files |
| Tenant | `@themeply/core/tenant` | Untrusted patch JSON |

Subpaths re-export the same module instances as the root entry (`compiler-compatibility.md`).

## Delivery (P3)

- **CLI** — `inspect`, `explain`, `graph`, `diff`, `doctor`, `migrate` (dry-run) over one compile.
- **Vite** — `virtual:themeply.css`, atomic `.themeply/manifest.json` (+ optional `csp.json`).
- **Internal tooling** — packed-consumer matrix, internal testing kit (D8), internal Stylelint rules (D9).

## Out of scope (explicit)

- Published `@themeply/testing` / `@themeply/stylelint-plugin` until external reuse proves a package (D8, D9, D4).
- Composer/Blade, new UI adapters, preset registry — see repository [`ROADMAP.md`](https://github.com/axiomasoft/themeply/blob/main/ROADMAP.md).
