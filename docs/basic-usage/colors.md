# @themeply/colors

Seed → 12-step OKLCH scale generator + WCAG 2.2 AA and advisory APCA contrast gate.

## Main exports

| Export | What it does |
|:--|:--|
| `generateScale` / `generateScalePair` | Seed color → 12-step OKLCH scale (light, or light+dark pair), Radix-shaped step roles. |
| `scaleToTokens` | Flatten a scale into a plain string dictionary — feeds `defineTokens('color', …)` from `@themeply/core`. |
| `contrastAPCA` | Signed APCA Lc between two colors (fail-closed — throws on unparsable colors). |
| `checkContrast` | Batch WCAG 2.2 AA + advisory APCA check over `{ fg, bg, usage }` pairs with coverage telemetry. |
| `checkThemeContrast` | Runs semantic contrast checks against a flat `varName → literal` dictionary (supports optional prefix). |
| `STEP_ROLES` / `LC_THRESHOLDS` | The 12 step roles table / the minimum `|Lc|` per usage (`body`/`text`/`large`/`non-text`). |

## Example

```ts
import { generateScalePair, scaleToTokens, checkContrast } from '@themeply/colors'

const accent = generateScalePair('oklch(0.55 0.15 155)')

const accentLightTokens = scaleToTokens(accent.light) // { '1': 'oklch(…)', …, '12': 'oklch(…)' }

const result = checkContrast([
  { fg: accent.light[11]!.css, bg: accent.light[0]!.css, usage: 'body' }, // step 12 over step 1 (0-based array)
])
result.pass // true | false
```

Full API & options → [`packages/colors/README.md` on GitHub](https://github.com/axiomasoft/themeply/tree/main/packages/colors#readme).
