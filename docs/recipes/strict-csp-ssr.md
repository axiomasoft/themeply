# Strict-CSP SSR Apps

Server-rendered applications (Laravel/Blade, Inertia, Symfony, Django, Rails, etc.) paired with Vue/Vite or Naive UI often enforce strict Content Security Policy headers that forbid `'unsafe-inline'` scripts and `'unsafe-inline'` styles. Themeply supports this architecture end to end without relaxing CSP or leaking framework runtime dependencies into server helpers.

## 1. Build CSS and CSP Artifacts (`@themeply/vite`)

Enable `cssImport` + `injectFouc` (when HTML is built by Vite) or emit artifacts directly atomic via `.themeply/manifest.json` and `.themeply/csp.json`:

```ts
// vite.config.ts
import { defineConfig } from 'vite'
import { themeply } from '@themeply/vite'
import theme from './theme.config'

export default defineConfig({
  plugins: [
    themeply({
      theme,
      tokensFiles: ['./theme.config.ts'],
      cssImport: true, // writes `.themeply/theme.css`
      artifacts: true, // writes `.themeply/manifest.json` (+ `.themeply/csp.json` when injectFouc enabled)
    }),
  ],
})
```

For SSR shells that render `<head>` outside Vite, build `.themeply/csp.json` cleanly via `@themeply/core/delivery`:

```ts
import { themeInitScript } from '@themeply/core/anti-fouc'
import { buildCspArtifact, serializeCspArtifact } from '@themeply/core/delivery'

const script = themeInitScript({
  storageKey: 'themeply-theme',
  attribute: 'data-theme',
  themes: ['light', 'dark'],
  default: 'system',
})

const cspArtifact = buildCspArtifact({
  script,
  storageKey: 'themeply-theme',
  attribute: 'data-theme',
})
// cspArtifact.script.directive -> "'sha256-...'"
```

## 2. CSP-Safe Anti-FOUC in `<head>`

`@themeply/core/anti-fouc` has zero dependencies (safe in Node, Deno, edge workers, and build scripts):

- Include the hash from `cspArtifact.script.directive` (`'sha256-...'`) in your HTTP `Content-Security-Policy: script-src` header (or emit `<script nonce="...">`).
- Never transform whitespace or comments inside `script` between hashing and rendering, or the `sha256` digest will not match.

## 3. External Stylesheet Delivery + Zero Inline `<style>` Injection

1. Serve the compiled `@themeply/css/index.css` and `tokens.css` (or `.themeply/theme.css`) as external linked stylesheets (`style-src 'self'`).
2. When switching themes at runtime via `@themeply/vue` (`useTheme()`), Themeply disables transitions briefly via the `[data-themeply-switching]` attribute selector shipped in `@themeply/css` (`@layer themeply.utilities`), instead of injecting an inline `<style>` tag into `<head>`. No `'unsafe-inline'` style exception is ever required.
3. Pass `themes: ['light', 'dark', ...]` explicitly in both `themeInitScript(...)` and `useTheme(...)` / `themeplyPlugin` so storage reads fail closed against the known allowlist.

## 4. Multi-Tenant Overrides & Adapters

- Validate untrusted tenant patches with `applyThemePatch` / `composeTenantTheme` from `@themeply/core/tenant` (`TENANT_PATCH_POLICIES`, bounded depth/key/value checks, prototype-pollution guards, CSS metachar rejection).
- Coexist cleanly with Tailwind v4 (`themeply build --tailwind` + `@themeply/tailwind`) and Naive UI (`toNaive(resolved, { theme })` from `@themeply/naive`).
