---
aside: false
---

# Live Playground

Experiment with Themeply directly in your browser. Pick a preset or enter any brand hex color, switch
between **Light** and **Dark** modes or **sRGB / Display P3** gamuts, inspect the WCAG 2.2 AA and APCA
contrast gate, and copy the compiled `tokens.css`, Tailwind v4 `@theme` bridge, Naive UI overrides, or
DTCG 2025.10 export.

Everything below runs live on the real `@themeply/core`, `@themeply/colors`, `@themeply/tailwind`, and
`@themeply/naive` packages.

<ThemePlayground />

## What is happening under the hood

1. **`@themeply/colors`** calls `generateScalePair(seed, { gamut, seedPolicy: 'clamp' })` to compute a
   12-step Radix-shaped OKLCH ramp for light and dark appearances, then evaluates every semantic pair
   with `checkThemeContrast()`.
2. **`@themeply/core`** structures the tokens via `defineTokens` and `defineTheme`, runs `resolveTheme`
   to detect cycles or collisions, and emits `tokens.css` (`serializeThemeCss`) and DTCG JSON (`toDTCG`).
3. **`@themeply/tailwind`** maps canonical token namespaces into Tailwind v4 via `tailwindBridge(resolved, { darkVariant: true })`.
4. **`@themeply/naive`** translates the active theme's resolved tokens into Naive UI `GlobalThemeOverrides`
   via `toNaive(resolved, { theme, appearance })` with hex/hex8 literals and derived hover/pressed states.
