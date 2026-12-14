# @themeply/flutter

Build from the workspace root after `pnpm run build`.

```sh
node packages/cli/dist/cli.js build --target vue,tailwind,flutter
node packages/cli/dist/cli.js build --target flutter --out packages/flutter/generated
(cd packages/flutter && flutter pub get && flutter analyze --fatal-infos --fatal-warnings && flutter test)
```

The target build reads `tokens/theme.resolver.json` and the adjacent
`aifina-atelier/*.json`. Use `--config` to select another copy of this bundle.
The default output directory is `dist`. Keep both generated Dart files together
and import `aifina_tokens.g.dart` to use `AfTheme` and `AfThemeData`.
The Vue target emits `tokens.css` for `data-theme`, `data-density` and
`data-contrast`. Tailwind adds `tailwind.css` with inline bindings.

Pass flat tenant colors including `ax.color.accent` and `ax.color.surface`
to `enforceAtelierBrand` in `@themeply/colors` before delivery. The generated
Dart method `enforceProtectedInvariants` applies a precomputed patch and
reinstates all six semantic colors for the current brightness and gamut.
