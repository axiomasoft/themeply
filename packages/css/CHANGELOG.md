# @themeply/css

## 0.1.0

### Minor Changes

- 01757a8: Fix the Tailwind v4 co-existence recipe (README, audit #16) — the documented order put every
  `themeply.*` layer below Tailwind's Preflight, breaking typography and `.btn`/component styling.
  Added a new `layers-tailwind.css` entry with the verified `@layer` order statement.

  `composition.css` primitives (`.container`, `.cover`, `.with-sidebar`) now declare
  `box-sizing: border-box` locally, so they render correctly when imported without `reset.css`
  (audit #26). `themeply.base` now sets an explicit `font-weight` on `h1..h4` (Tailwind Preflight's
  `font-weight: inherit` otherwise wins regardless of layer order).

  Default theme (`tokens.css`): the color scale regenerated on the fixed Radix-conformant ramp
  (P8.5) changes 20 of 24 color variable values; `--color-focus-ring` and `--color-link` (dark)
  gained literal overrides to clear the APCA contrast gate. Four new roles —
  `--color-on-{success,warning,error,info}` — were added for UI adapters (`@themeply/naive`).

- e111cce: Refactor and harden the Themeply monorepo across core compilation, color science, CSS contracts,
  framework adapters, CLI, CI, and documentation:

  - **Core compiler & DTCG**: enforce strict CSS-safety validation across resolution and
    serialization, tighten per-theme graph analysis and deterministic ordering/fingerprinting, expand
    subpath exports (`./anti-fouc`, `./delivery`), and optimize compiler/DTCG hot paths.
  - **Colors & CSS**: complete APCA/WCAG 2.2 contrast tooling and maintain zero-`!important`
    layered CSS contracts.
  - **Framework adapters (`@themeply/vite`, `@themeply/vue`, `@themeply/nuxt`, `@themeply/naive`,
    `@themeply/tailwind`)**: decouple `@themeply/vite` from `@themeply/vue`, harden CSP-safe theme
    switching and SSR anti-FOUC init delivery, standardize adapter error codes (`ThemeplyError`),
    and expose `toNaive`.
  - **CLI & release verification**: expand diagnostics, token lookup/explain queries, exit code `2`
    CLI error reporting, tarball/export verification (`check:pack`), and architecture documentation.
