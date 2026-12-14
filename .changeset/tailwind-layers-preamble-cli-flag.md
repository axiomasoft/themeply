---
"@themeply/tailwind": minor
"@themeply/cli": minor
---

`themeply build` gained an opt-in `--tailwind-layers` flag (P-D67): it prepends the
`@layer theme, base, themeply.tokens, …, components, utilities;` order-statement (the same
statement as `@themeply/css/layers-tailwind.css`, P-D61) as the first line of the emitted
`tokens.css`. Without the flag, output is byte-for-byte unchanged.

This closes a gap in the P8.7 recipe: it fixed layer ordering for consumers importing
`@themeply/css` directly, but not for the static-artifact channel (`themeply build → <link>`)
that pilots like vintera use — there, `--radius-*`/`--font-*`/`--text-*` tokens whose names
mirror Tailwind's own namespaces (by design, D5) were losing to Tailwind's defaults.

`@themeply/tailwind` exports two new symbols: `TAILWIND_LAYER_ORDER` and
`tailwindLayerPreamble()`.
