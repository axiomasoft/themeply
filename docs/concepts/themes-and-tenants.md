# Multi-theme and tenants

Themeply handles two distinct kinds of variation: **static named themes** known at build time (such as
`light`, `dark`, or `highContrast`), and **dynamic tenant overrides** loaded at runtime from a database
or API without rebuilding the application.

## Named themes and `schemes`

In `defineTheme()`, every entry under `themes` is a partial overlay over `base`:

```ts
import { defineTheme } from '@themeply/core'

export const theme = defineTheme({
  base: {
    color: {
      bg: { page: '#ffffff', elevated: '#ffffff' },
      text: '#111827',
      action: { primary: '#059669' },
    },
  },
  themes: {
    dark: {
      color: {
        bg: { page: '#09090b', elevated: '#18181b' },
        text: '#fafafa',
        action: { primary: '#10b981' },
      },
    },
    midnight: {
      color: {
        bg: { page: '#020617', elevated: '#0f172a' },
        text: '#f8fafc',
        action: { primary: '#38bdf8' },
      },
    },
  },
  schemes: {
    dark: 'dark',
    midnight: 'dark',
  },
})
```

`schemes` tells `serializeThemeCss()`, `@themeply/tailwind`, and `@themeply/naive` which themes have
dark polarity — even when the theme name is not literally `'dark'` (like `'midnight'`). That drives
`color-scheme: dark`, `@custom-variant dark`, and dark-mode component ink overrides.

`serializeThemeCss()` also supports `colorSchemeStrategy: 'selector' | 'light-dark' | 'hybrid'` to emit
native CSS `light-dark()` declarations alongside (or instead of) selector blocks, and guards `@property`
generation against computationally dependent values like `currentColor`.

## Theme inheritance & multi-axis themes

- **Inheritance (`extendTheme`):** Immutably derives child or brand themes from a parent `ThemeDefinition`,
  merging `base`, `themes`, and `schemes` without mutating the parent.
- **Multi-axis composition (`defineAxesTheme`, `resolveAxesTheme`, `serializeAxesCss`):** Compose
  independent axes (`mode`, `brand`, `density`, …) tied to attributes or `@media` queries plus sparse
  cross-axis `variants` without generating a Cartesian product of CSS selectors.
- **Build-time contracts (`defineContract`, `validateThemeContract`, `createContractValidatorExtension`):**
  Validate resolved themes with any zero-dependency `StandardSchemaV1` schema either standalone or inside
  `compileTheme()`.

## Runtime tenant patches

When each customer workspace supplies custom brand tokens at runtime, use the tenant patch APIs from
`@themeply/core` (or `@themeply/core/tenant`) instead of rebuilding CSS:

- `applyThemePatch(resolved, patch, opts)` — validates and serializes a flat patch against `resolved`.
- `composeTenantTheme(resolved, tenantPatch, opts)` — composes a layered `{ base, themes }` tenant
  patch with strict precedence (`base < tenant base < theme < tenant theme`) and propagates updates across
  all `dependents` in `ref` chains.
- `applyTenantThemePatch(target, resolved, tenantPatch, opts)` — validates and applies variables
  directly to a DOM element (for example `document.documentElement`).
- `tenantThemeSchema(resolved, opts)` — generates a JSON Schema matching the exact allowlisted paths
  for backend/form validation.

```ts
import { composeTenantTheme, resolveTheme } from '@themeply/core'

const baseResolved = resolveTheme(theme)

const result = composeTenantTheme(
  baseResolved,
  {
    base: { color: { action: { primary: '#0284c7' } } },
    themes: { dark: { color: { action: { primary: '#38bdf8' } } } },
  },
  { policy: 'branding' },
)

// result.css can be emitted into a nonce-protected <style> tag or adoptedStyleSheets
```

## Trust policies (single source of truth)

Every tenant patch runs through a shared security policy consumed identically by the runtime patcher,
patch grammar, and `tenantThemeSchema()`:

| Policy | Max depth / keys / value len | Primitive / internal paths | Typical use |
|:--|:--|:--|:--|
| `branding` *(default)* | `6` / `48` / `128` | Blocked | Untrusted tenant workspace branding from UI/API |
| `extended` | `8` / `128` / `256` | Blocked | Richer semantic customization without primitive overrides |
| `trusted` *(explicit opt-in)* | `12` / `512` / `1024` | Allowed | First-party / platform-owned configuration |

Across all trust levels:

- Composite token types outside `ALLOWED_TENANT_TYPES` (such as `shadow`, `gradient`, `cubicBezier`)
  are rejected (`UNSUPPORTED_TENANT_TYPE`).
- CSS injection tokens (`{`, `}`, `;`, `/*`, `*/`, newlines), control characters, cross-graph reference
  cycles (`CYCLE`), and prototype keys (`__proto__`, `constructor`, `prototype`) are rejected (`UNSAFE_CSS_TOKEN`,
  `PATCH_UNICODE`, `UNSAFE_PATH`).
- Paths missing from `base` fail loudly with `UNKNOWN_PATH`.

Next: [Strict-CSP & SSR recipe](/recipes/strict-csp-ssr).
