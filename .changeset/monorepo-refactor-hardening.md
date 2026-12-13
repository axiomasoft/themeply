---
"@themeon/core": minor
"@themeon/colors": minor
"@themeon/css": minor
"@themeon/vite": minor
"@themeon/vue": minor
"@themeon/nuxt": minor
"@themeon/naive": minor
"@themeon/tailwind": minor
"@themeon/cli": minor
---

Refactor and harden the ThemeOn monorepo across core compilation, color science, CSS contracts,
framework adapters, CLI, CI, and documentation:

- **Core compiler & DTCG**: enforce strict CSS-safety validation across resolution and
  serialization, tighten per-theme graph analysis and deterministic ordering/fingerprinting, expand
  subpath exports (`./anti-fouc`, `./delivery`), and optimize compiler/DTCG hot paths.
- **Colors & CSS**: complete APCA/WCAG 2.2 contrast tooling and maintain zero-`!important`
  layered CSS contracts.
- **Framework adapters (`@themeon/vite`, `@themeon/vue`, `@themeon/nuxt`, `@themeon/naive`,
  `@themeon/tailwind`)**: decouple `@themeon/vite` from `@themeon/vue`, harden CSP-safe theme
  switching and SSR anti-FOUC init delivery, standardize adapter error codes (`ThemeonError`),
  and introduce `toNaive` (with deprecated `toNative` alias).
- **CLI & release verification**: expand diagnostics, token lookup/explain queries, exit code `2`
  CLI error reporting, tarball/export verification (`check:pack`), and architecture documentation.
