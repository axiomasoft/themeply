# @themeply/tailwind

## 0.1.0

### Minor Changes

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

- de86c7b: `themeply build` gained an opt-in `--tailwind-layers` flag (P-D67): it prepends the
  `@layer theme, base, themeply.tokens, …, components, utilities;` order-statement (the same
  statement as `@themeply/css/layers-tailwind.css`, P-D61) as the first line of the emitted
  `tokens.css`. Without the flag, output is byte-for-byte unchanged.

  This closes a gap in the P8.7 recipe: it fixed layer ordering for consumers importing
  `@themeply/css` directly, but not for the static-artifact channel (`themeply build → <link>`)
  that pilots like vintera use — there, `--radius-*`/`--font-*`/`--text-*` tokens whose names
  mirror Tailwind's own namespaces (by design, D5) were losing to Tailwind's defaults.

  `@themeply/tailwind` exports two new symbols: `TAILWIND_LAYER_ORDER` and
  `tailwindLayerPreamble()`.

- 01bd07d: Fix the generated bridge form: it now emits `@theme reference { ... }` with literal values from
  the resolver (not `@theme inline` with self-referential `var()`-mappings). The old form had two
  blocking defects proven by compiling real Tailwind 4.3.2 output in a browser: (1) `--breakpoint-*`
  mapped through a variable meant Tailwind interpolated a raw `var(...)` string into `@media
(width >= ...)`, an invalid media query that silently killed every `md:`/`lg:` responsive variant
  (audit #4); (2) the self-referential `--x: var(--x)` form still emits a _global_ `--x` declaration
  in `:root,:host`, which — depending on CSS import order — collapses into an unresolvable cycle
  that zeroes out every token in the page (audit #5). `--breakpoint-*` is now always emitted as a
  literal; `--shadow-*` is the one exception kept as `var(--shadow-*)` (so shadows still swap with
  `[data-theme]`); every other namespace uses the resolved literal value. Runtime theme-swapping for
  non-shadow tokens (colours, spacing, radii, ...) is unaffected — only breakpoints stop being
  theme-swappable, which they never validly were in Tailwind anyway (documented as a limitation in
  the README).

### Patch Changes

- Updated dependencies [f2c8cb5]
- Updated dependencies [360734f]
- Updated dependencies [01bd07d]
- Updated dependencies [b21b39a]
- Updated dependencies [5439ec7]
- Updated dependencies [682c572]
- Updated dependencies [54ccc22]
- Updated dependencies [63ffd44]
- Updated dependencies [b80bc8a]
- Updated dependencies [1128b88]
- Updated dependencies [861286c]
- Updated dependencies [e111cce]
- Updated dependencies [9c7e333]
- Updated dependencies [add30e0]
- Updated dependencies [af498c9]
  - @themeply/core@0.1.0
