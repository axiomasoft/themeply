# Installation

Every Themeply package is **ESM-only** and requires **Node `>= 22.18.0`** (and **TypeScript `>= 5.4`**
if using TypeScript). Install only the packages your stack uses.

## Package availability (pre-1.0)

Themeply is currently **pre-1.0** (`0.0.0` workspace manifests) and has not yet been published to the
public npm registry. Until the first `changeset version` publish lands on npmjs, install from a
git dependency or monorepo `workspace:*` link.

Once published, package installs follow the scoped `@themeply/*` names below.

## Core (always needed)

```sh
pnpm add @themeply/core
```

## CSS foundation and OKLCH color scales

```sh
pnpm add @themeply/css @themeply/colors
```

## Vue (SPA or SSR)

```sh
pnpm add @themeply/vue @themeply/core vue
```

## Nuxt 4

```sh
pnpm add @themeply/nuxt
```

Requires `nuxt >= 4.0.0` as a peer dependency.

## Vite (plain Vue, vanilla SPAs, Laravel + Vite)

```sh
pnpm add @themeply/vite @themeply/core vite
```

Requires `vite ^7 || ^8` as a peer dependency. Does not depend on `@themeply/vue`.

## Tailwind v4 bridge

```sh
pnpm add @themeply/tailwind
```

## Naive UI adapter

```sh
pnpm add @themeply/naive
```

Requires `naive-ui ^2.44` and `vue ^3.5` as peer dependencies.

## CLI (`themeply`)

The CLI package is `@themeply/cli` and exposes the `themeply` binary:

```sh
pnpm add -D @themeply/cli
```

Next: [Quick Start](/introduction/quick-start).
