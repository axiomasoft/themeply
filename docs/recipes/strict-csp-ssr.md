# Strict-CSP SSR Apps

Server-rendered applications (Laravel/Blade, Inertia, Symfony, Django, Rails, etc.) paired with Vue/Vite or Naive UI often enforce strict Content Security Policy headers that forbid `'unsafe-inline'` scripts and `'unsafe-inline'` styles. ThemeOn supports this architecture end to end without relaxing CSP or leaking framework runtime dependencies into server helpers.

## 1. Build CSS and CSP Artifacts (`@themeon/vite`)

Enable `cssImport` + `injectFouc` (when HTML is built by Vite) or emit artifacts directly atomic via `.themeon/manifest.json` and `.themeon/csp.json`:

```ts
// vite.config.ts
import { defineConfig } from 'vite'
import { themeon } from '@themeon/vite'
import theme from './theme.config'

export default defineConfig({
  plugins: [
    themeon({
      theme,
      tokensFiles: ['./theme.config.ts'],
      cssImport: true, // writes `.themeon/theme.css`
      artifacts: true, // writes `.themeon/manifest.json` (+ `.themeon/csp.json` when injectFouc enabled)
    }),
  ],
})
```

For SSR shells that render `<head>` outside Vite, build `.themeon/csp.json` cleanly via `@themeon/core/delivery`:

```ts
import { themeInitScript } from '@themeon/core/anti-fouc'
import { buildCspArtifact, serializeCspArtifact } from '@themeon/core/delivery'

const script = themeInitScript({
  storageKey: 'themeon-theme',
  attribute: 'data-theme',
  themes: ['light', 'dark'],
  default: 'system',
})

const cspArtifact = buildCspArtifact({
  script,
  storageKey: 'themeon-theme',
  attribute: 'data-theme',
})
// cspArtifact.script.directive -> "'sha256-...'"
```

## 2. CSP-Safe Anti-FOUC in `<head>`

`@themeon/core/anti-fouc` has zero dependencies (safe in Node, Deno, edge workers, and build scripts):

- Include the hash from `cspArtifact.script.directive` (`'sha256-...'`) in your HTTP `Content-Security-Policy: script-src` header (or emit `<script nonce="...">`).
- Never transform whitespace or comments inside `script` between hashing and rendering, or the `sha256` digest will not match.

## 3. External Stylesheet Delivery + Zero Inline `<style>` Injection

1. Serve the compiled `@themeon/css/index.css` and `tokens.css` (or `.themeon/theme.css`) as external linked stylesheets (`style-src 'self'`).
2. When switching themes at runtime via `@themeon/vue` (`useTheme()`), ThemeOn disables transitions briefly via the `[data-themeon-switching]` attribute selector shipped in `@themeon/css` (`@layer themeon.utilities`), instead of injecting an inline `<style>` tag into `<head>`. No `'unsafe-inline'` style exception is ever required.
3. Pass `themes: ['light', 'dark', ...]` explicitly in both `themeInitScript(...)` and `useTheme(...)` / `themeonPlugin` so storage reads fail closed against the known allowlist.

## 4. Multi-Tenant Overrides & Adapters

- Validate untrusted tenant patches with `applyThemePatch` / `composeTenantTheme` from `@themeon/core/tenant` (`TENANT_PATCH_POLICIES`, bounded depth/key/value checks, prototype-pollution guards, CSS metachar rejection).
- Coexist cleanly with Tailwind v4 (`themeon build --tailwind` + `@themeon/tailwind`) and Naive UI (`toNaive(resolved, { theme })` from `@themeon/naive`).
