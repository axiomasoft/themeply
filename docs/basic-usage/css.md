# @themeply/css

CSS foundation: `@layer` cascade, reset, base typography, layout composition, component
skeletons.

## Main exports (entry points)

| Entry | What it does |
|:--|:--|
| `./tokens.css` | Generated default theme (light base + `dark` theme) — `@themeply/core`+`@themeply/colors` dogfood. |
| `./layers.css` / `./layers-tailwind.css` | `@layer` order declaration — plain, or co-existing with Tailwind v4. |
| `./reset.css` / `./base.css` | Minimal reset + tag typography on contract variables. |
| `./composition.css` | 8 layout primitives: `.container`/`.stack`/`.cluster`/`.with-sidebar`/`.center`/`.cover`/`.switcher`/`.grid`. |
| `./blueprints.css` | Site-zone recipes: `.page-shell`/`.site-header`+`.site-nav`/`.hero`/`.section`/`.site-footer`. |
| `./components.css` / `./utilities.css` | `.btn`/`.badge`/`.card` skeletons + 6 intentional utilities. |
| `./index.css` | Convenience aggregate — everything but `tokens` (bring your own theme). |
| `.` (JS) | `CSS_CONTRACT` / `THEMEPLY_LAYERS` — machine-readable variable contract, input for `themeply check`. |

## Example

```html
<link rel="stylesheet" href="node_modules/@themeply/css/dist/tokens.css" />
<link rel="stylesheet" href="node_modules/@themeply/css/dist/index.css" />
```

or, with a bundler resolving package exports:

```css
@import "@themeply/css/tokens.css";
@import "@themeply/css/index.css";
```

`tokens.css` must be imported **before** `index.css` — it declares the `sys`-layer custom
properties every other layer falls back to.

Full API & options → [`packages/css/README.md` on GitHub](https://github.com/axiomasoft/themeply/tree/main/packages/css#readme).
