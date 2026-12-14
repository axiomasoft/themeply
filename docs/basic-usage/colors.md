# @themeply/colors

Seed → 12-step OKLCH scale generator, WCAG 2.2 AA/AAA & advisory APCA contrast gate, OKLCH
auto-remediation, complete theme palette synthesis, and Machado 2009 CVD distinguishability checks
(powered by `colorjs.io/fn`).

## Main exports

| Export | What it does |
|:--|:--|
| `generateScale` / `generateScalePair` | Seed color → 12-step OKLCH scale (`seedPolicy: 'error' | 'clamp' | 'preserve'`), Radix-shaped step roles. |
| `scaleToTokens` | Flatten a scale into a plain string dictionary — feeds `defineTokens('color', …)` from `@themeply/core`. |
| `contrastAPCA` / `contrastWCAG22Ratio` / `evaluateWcag22Policy` | Signed APCA `Lc`, WCAG 2.2 contrast ratio, and AA/AAA policy evaluation (fail-closed on bad/alpha inputs). |
| `checkContrast` / `checkThemeContrast` | Batch WCAG 2.2 (`level: 'AA' | 'AAA'`) + advisory APCA checks with coverage & indeterminate telemetry. |
| `solveOnColor` / `ensureContrast` / `remediateThemeLookup` | Perceptual OKLCH contrast solver that picks accessible foreground ink or minimally adjusts lightness to pass AA/AAA + APCA. |
| `generateThemePalette` | Synthesizes harmonized brand, tinted neutral, and semantic status scales + verified `roles` CSS vars from any brand seed. |
| `simulateCvd` / `deltaEOk` / `checkCvdDistinguishability` | Machado 2009 linear-sRGB color vision deficiency simulation (`protanopia`, `deuteranopia`, `tritanopia`, `achromatopsia`) & OKLab ΔE validation. |
| `STEP_ROLES` / `LC_THRESHOLDS` | The 12 step roles table / the minimum `|Lc|` per usage (`body`/`text`/`large`/`non-text`). |

## Example

```ts
import {
  generateScalePair,
  generateThemePalette,
  checkThemeContrast,
  checkCvdDistinguishability,
} from '@themeply/colors'

// Preserves exact ultra-dark or bright seeds when requested:
const accent = generateScalePair('#0f172a', { seedPolicy: 'preserve' })

// Complete palette + WCAG AA/AAA remediated semantic CSS variables:
const palette = generateThemePalette({
  brand: '#2563eb',
  appearance: 'light',
  contrastLevel: 'standard', // or 'high' for WCAG AAA
})
checkThemeContrast(palette.roles, { level: 'AA' }).pass // true

// Ensure status tokens stay distinguishable under CVD:
checkCvdDistinguishability({
  success: palette.roles['--color-success']!,
  warning: palette.roles['--color-warning']!,
  error: palette.roles['--color-error']!,
  info: palette.roles['--color-info']!,
})
```

Full API & options → [`packages/colors/README.md` on GitHub](https://github.com/axiomasoft/themeply/tree/main/packages/colors#readme).
