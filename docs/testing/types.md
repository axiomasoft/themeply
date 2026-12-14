# TypeScript compatibility fixtures (P2.4)

Packed tarballs (never `workspace:*`) prove supported call sites and guard against silent type narrowing.

## Commands

| Command | Purpose |
|:--|:--|
| `pnpm test:types` | `pnpm build`, pack to `.tmp-consumer-packs/`, run matrix |
| `pnpm test:types` only | Assumes packs exist or uses vitest global setup to pack |

The types lane reuses `.tmp-consumer-packs/` when `THEMEPLY_CONSUMER_PACK_DIR` is set (same directory as `pnpm test:consumers`). Pack install helpers: `tests/internal/pack-harness/` (`docs/testing/internal-kit.md`).

## Matrix

Source of truth: `tests/types/matrix.manifest.json`

| Cell | Role |
|:--|:--|
| `positive-core-subpaths` | Root + `@themeply/core/*` subpaths typecheck together |
| `positive-colors` | `@themeply/colors` public API |
| `positive-vue-subpaths` | `@themeply/vue` and `./anti-fouc` |
| `positive-vite` | `@themeply/vite` plugin factory + options type |
| `positive-typed-themes` | Minimum TypeScript 5.4.5, `skipLibCheck: false`, `exactOptionalPropertyTypes`: precise token types, theme names and `ThemeplyRegister` augmentation |
| `negative-unexported-subpath` | `@ts-expect-error` on a path outside `exports` |

## Gate self-check

`tests/types/src/gate-self.test.ts` removes an expected error suppression and asserts `tsc` fails.
