# Token model

Themeply separates design tokens into two authoring layers and compiles them through one deterministic
pipeline so build-time CSS and runtime adapters always see the exact same variable names and values.

```
defineTokens()  ──▶  defineTheme()  ──▶  resolveTheme()  ──▶  serializeThemeCss() / adapters
 (ref palette)       (sys + themes)       (IR + checks)        (CSS vars, Tailwind, Naive, DTCG)
```

## Reference tokens (`defineTokens`)

Use `defineTokens(group, tree)` to declare reusable palettes, spacing scales, radii, typography, or
durations. Each leaf becomes a typed `Token` reference you can plug into `defineTheme()`:

```ts
import { defineTokens } from '@themeply/core'

const color = defineTokens('color', {
  brand: {
    500: 'oklch(0.62 0.16 155)',
    600: 'oklch(0.55 0.13 155)',
  },
  neutral: {
    0: 'oklch(0.99 0 0)',
    950: 'oklch(0.14 0 0)',
  },
})

const space = defineTokens('space', {
  2: '0.5rem',
  4: '1rem',
  6: '1.5rem',
})
```

Every well-known root group infers its DTCG-aligned `TokenType`:

| Root group | Inferred type | Example value |
|:--|:--|:--|
| `color` | `color` | `'oklch(0.55 0.13 155)'`, `'#16a34a'` |
| `space`, `radius`, `tracking`, `breakpoint` | `dimension` | `'1rem'`, `'8px'` |
| `text` | `text` | `{ size: '1rem', lineHeight: 1.5 }` |
| `font` | `fontFamily` | `'Inter, system-ui, sans-serif'` |
| `fontWeight` | `fontWeight` | `600`, `'700'` |
| `leading`, `z` | `number` | `1.5`, `50` |
| `duration` | `duration` | `'150ms'`, `'0.2s'` |
| `ease` | `cubicBezier` | `'cubic-bezier(0.2, 0, 0, 1)'` |
| `shadow` | `shadow` | `'0 4px 12px rgb(0 0 0 / 0.12)'` |
| `gradient` | `gradient` | `'linear-gradient(135deg, ...)'` |

Dimension groups reject unitless numbers (such as `space: { 4: 16 }`) at authoring/resolution time
with `ThemeplyError('BAD_VALUE')` so ambiguous units never slip into CSS.

## Semantic contract (`defineTheme`)

`defineTheme()` binds your reference tokens into semantic roles under `base` and optional theme
overlays under `themes` (such as `dark` or `highContrast`):

```ts
import { defineTheme } from '@themeply/core'

export const theme = defineTheme({
  base: {
    color: {
      bg: { page: color.neutral[0] },
      text: color.neutral[950],
      action: {
        primary: color.brand[600],
        primaryHover: color.brand[500],
      },
    },
    space: { 4: space[4] },
    text: {
      base: { size: '1rem', lineHeight: 1.5 },
    },
  },
  themes: {
    dark: {
      color: {
        bg: { page: color.neutral[950] },
        text: color.neutral[0],
      },
    },
  },
  schemes: {
    dark: 'dark',
  },
})
```

`defineTheme()` validates every patch path against `base` (unknown paths throw
`ThemeplyError('UNKNOWN_PATH')`), freezes the resulting definition, and rejects reserved prototype keys
(`__proto__`, `constructor`, `prototype`) with `ThemeplyError('UNSAFE_PATH')`.

## Resolution and `refLayer`

`resolveTheme(theme, options)` walks `base` and all `themes`, resolves references, checks for cycles
(`CYCLE`) and variable name collisions (`NAME_COLLISION`), and returns a `ResolvedTheme`:

- **`refLayer: 'referenced'` (default):** emits `ref` tokens only for references actually used by
  `base`/`themes`, keeping CSS `var(--...)` chains intact in `serializeThemeCss` while keeping flat
  literal values on `resolved.tokens[].value` for JS adapters like `@themeply/naive`.
- **`refLayer: 'all'`:** emits every reachable `ref` token.
- **`refLayer: 'inline'`:** collapses references directly into literals inside emitted CSS.

## Naming engine

Token paths convert deterministically into CSS custom properties via kebab-casing:

- `['color', 'bg', 'page']` → `--color-bg-page`
- `['color', 'action', 'primaryHover']` → `--color-action-primary-hover`
- `['text', '2xl']` (`TextStyleValue`) → `--text-2xl` (font-size) and `--text-2xl--line-height`
- With `{ prefix: 'acme' }` → `--acme-color-bg-page`

Adapters such as `@themeply/tailwind` and `@themeply/naive` read canonical `token.path` rather than
guessing from prefixed strings, so adding a prefix never breaks adapter mappings.

Next: [Colors & contrast](/concepts/colors-and-contrast).
