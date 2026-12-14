# CLI (`themeply`)

`init` / `build` / `check` / `schema` / `inspect` / `explain` / `graph` / `diff` / `doctor` / `migrate` — scaffold themes, compile CSS, and run AST checks & semantic diffs.

## Main exports

| Command / export | What it does |
|:--|:--|
| `themeply init` | Scaffolds `theme/theme.config.ts` (minimal neutral+accent theme via `defineTheme`); `--tailwind` also scaffolds a bridge stub. |
| `themeply build` | Compiles `theme.config.ts` → `tokens.css` (`resolveTheme`/`serializeThemeCss`); `--tailwind <path>` also emits the Tailwind bridge. |
| `themeply check` | AST-backed coverage, WCAG 2.2 AA + APCA contrast, and hardcoded-literal linters (CSS & `.vue`). |
| `runInit` / `runBuild` / `runCheck` / `runSchema` (`.` JS entry) | Programmatic API behind CLI subcommands — for embedding/testing outside the CLI binary. |

## Example

```sh
npm i -D @themeply/cli
themeply init                 # writes theme/theme.config.ts
themeply build                # theme/theme.config.ts → tokens.css
themeply check                # token coverage / APCA contrast / hardcode lint
```

Exit code is `1` only when at least one `error`-level `check` finding was reported — warnings
never affect the exit code.

Full API & options → [`packages/cli/README.md` on GitHub](https://github.com/axiomasoft/themeply/tree/main/packages/cli#readme).
