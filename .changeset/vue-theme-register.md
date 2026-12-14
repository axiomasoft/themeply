---
"@themeply/vue": minor
---

Opt-in typed theme names for `useTheme()` / `$theme`: augment the new `ThemeplyRegister` interface
(`declare module '@themeply/vue' { interface ThemeplyRegister { theme: 'light' | 'dark' } }`).
After that, `set()`, `toggle()`, `theme`, `preference`, `themes` and `system` use the registered
union, with `'system'` always allowed as a preference. The union can be derived from a
`@themeply/core` definition: `'light' | keyof (typeof theme)['themes']`. Without augmentation
everything stays `string`. New types: `ThemeplyRegister`, `ThemeName`, `ThemeNameOf`,
`ThemePreference`.
