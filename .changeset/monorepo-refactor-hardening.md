---
"@themeply/core": minor
"@themeply/colors": minor
"@themeply/css": minor
"@themeply/vite": minor
"@themeply/vue": minor
"@themeply/nuxt": minor
"@themeply/naive": minor
"@themeply/tailwind": minor
"@themeply/cli": minor
---

Refactor and harden the Themeply monorepo across core compilation, color science, CSS contracts,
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
