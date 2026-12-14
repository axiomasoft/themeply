# Colors and contrast

`@themeply/colors` generates perceptually uniform 12-step OKLCH scales from a single seed color and
enforces contrast across semantic pairs before a theme ships.

## 12-step OKLCH scales

`generateScale(seed, opts)` and `generateScalePair(seed, opts)` produce a 12-step scale modeled on
Radix Colors step semantics:

| Step | Array index (`scale[i]`) | Role |
|:--|:--|:--|
| 1 | `scale[0]` | App background |
| 2 | `scale[1]` | Subtle background |
| 3 | `scale[2]` | UI element background |
| 4 | `scale[3]` | Hovered UI element background |
| 5 | `scale[4]` | Active or selected UI element background |
| 6 | `scale[5]` | Subtle borders and separators |
| 7 | `scale[6]` | UI element border and focus rings |
| 8 | `scale[7]` | Hovered UI element border |
| 9 | `scale[8]` | Solid background (seed) |
| 10 | `scale[9]` | Hovered solid background |
| 11 | `scale[10]` | Low-contrast text |
| 12 | `scale[11]` | High-contrast text |

```ts
import { generateScalePair, scaleToTokens } from '@themeply/colors'

const emerald = generateScalePair('#16a34a', {
  gamut: 'srgb',       // or 'p3' for wide-gamut Display P3 CSS output
  seedPolicy: 'clamp', // default 'error' fails loud if seed L is outside [0.5, 0.93]
})

// Array indices are 0-based (index 8 is step 9, index 11 is step 12):
emerald.light[8]!.css  // step 9 solid background
emerald.light[11]!.css // step 12 high-contrast text

// scaleToTokens maps steps to string keys '1'..'12':
const tokens = scaleToTokens(emerald.light) // { '1': 'oklch(...)', ..., '12': 'oklch(...)' }
```

### Seed lightness band & `seedPolicy`

Step 9 solid surfaces only work cleanly when the seed lightness `L` lies inside `[SEED_L_MIN, SEED_L_MAX]`
(`0.5` to `0.93`). By default (`seedPolicy: 'error'`), an out-of-band seed throws
`ColorsError('SEED_OUT_OF_BAND')` so a near-black or near-white seed does not silently collapse steps
10–12.

- Pass `seedPolicy: 'clamp'` (with an optional `onSeedAdjusted` callback) when accepting arbitrary
  user-chosen colors in a theme builder or playground.
- Pass `seedPolicy: 'preserve'` to anchor step 9 exactly to an ultra-dark (`#0f172a`) or bright yellow
  (`#facc15`) brand color while shaping the remaining scale steps around it.

## Normative WCAG 2.2 AA / AAA + Advisory APCA

Contrast verification has two channels:

- **Normative gate (`pass`):** WCAG 2.2 AA (`4.5:1` for normal text, `3:1` for large text and non-text
  UI components/focus rings) or WCAG 2.2 AAA (`7:1` normal text, `4.5:1` large text) when passing
  `level: 'AAA'`. Fails closed if any pair fails, is `indeterminate` (unparseable color,
  gradient, or semi-transparent background without a `base` backdrop), or if zero pairs were checked.
- **Advisory channel (`apcaPass`):** APCA `|Lc|` thresholds (`75` body, `60` text, `45` large/non-text),
  reported alongside WCAG without overriding the normative `pass` boolean.

```ts
import { checkThemeContrast } from '@themeply/colors'
import { resolveTheme } from '@themeply/core'

const resolved = resolveTheme(theme)
const lookup = Object.fromEntries(resolved.tokens.map((t) => [t.varName, t.value]))

const report = checkThemeContrast(lookup, { level: 'AA' })
if (!report.pass) {
  console.error('Contrast gate failed:', report.wcagReports.filter((r) => r.result.status !== 'pass'))
}
```

In CI, `themeply check` runs the same `checkThemeContrast()` pipeline across base and every named
theme automatically.

## OKLCH Remediation, Palette Synthesis & CVD Checks

- **Auto-remediation:** `solveOnColor()`, `ensureContrast()`, and `remediateThemeLookup()` search in
  OKLCH with minimal ΔL adjustments (plus gamut mapping) so custom tenant colors automatically meet
  WCAG AA/AAA and APCA targets.
- **Complete palette synthesis:** `generateThemePalette({ brand, appearance, contrastLevel })` builds
  harmonized `brand`, tinted `neutral`, and status (`success`, `warning`, `error`, `info`) scales plus
  contrast-verified semantic `roles` (`--color-*`).
- **Color vision deficiency (CVD):** `simulateCvd()` (Machado 2009 linear-sRGB matrices), `deltaEOk()`,
  and `checkCvdDistinguishability()` verify that status/categorical tokens remain distinguishable under
  `protanopia`, `deuteranopia`, `tritanopia`, and `achromatopsia`.

Next: [Multi-theme & tenants](/concepts/themes-and-tenants).
