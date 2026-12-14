# Changelog

All `@themeply/*` packages are **pre-1.0**. Release automation (Changesets + `release.yml`) is wired
in the repository, and no version has been published to npm yet (`version: "0.0.0"` is the Changesets
placeholder until the first `changeset version` / publish).

Changes queued before the initial release are tracked in `.changeset/*.md`.

## Highlights in the pre-1.0 pipeline

- **Core compiler & DTCG 2025.10:** IR model, deterministic graph ordering and cycle detection,
  strict CSS-safety guards (`UNSAFE_CSS_TOKEN`, `UNSAFE_PATH`), multi-tenant composition with shared
  trust policies (`branding`, `extended`, `trusted`), and browser-safe subpath exports.
- **Colors & contrast gate:** 12-step OKLCH scale generator (`srgb` and `p3`), WCAG 2.2 AA normative
  gate, and advisory APCA `Lc` reporting.
- **CSS & Tailwind v4:** Zero-`!important` layered CSS foundation (`@themeply/css`) and `@theme reference`
  / `@theme inline` bridge with `@custom-variant dark` and layer preambles (`@themeply/tailwind`).
- **Adapters & runtime:** Naive UI `toNaive()` adapter with hex conversion and interaction-state
  derivation (`@themeply/naive`), SSR-safe `useTheme()` (`@themeply/vue`), Vite virtual CSS & HMR
  (`@themeply/vite`), and Nuxt module (`@themeply/nuxt`).
- **CLI & quality gates:** `init`, `build`, `check`, `schema`, `inspect`, `explain`, `graph`, `diff`,
  `doctor`, and `migrate`, backed by API-report, manifest, and pack-integrity gates.

Full commit history is on [GitHub](https://github.com/axiomasoft/themeply/commits/main).
