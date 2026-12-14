# CLI (`themeply`)

`init` / `build` / `check` / `schema` / `inspect` / `explain` / `graph` / `diff` / `doctor` / `migrate` / `mcp` — scaffold themes, compile CSS, run PostCSS AST & architecture checks, and serve theme intelligence to AI agents over MCP.

## Main exports

| Command / export | What it does |
|:--|:--|
| `themeply init` | Scaffolds `theme/theme.config.ts` (minimal neutral+accent theme via `defineTheme`); `--tailwind` also scaffolds a bridge stub. |
| `themeply build` | Compiles `theme.config.ts` → `tokens.css` (`resolveTheme`/`serializeThemeCss`); `--tailwind <path>` also emits the Tailwind bridge. |
| `themeply check` | PostCSS AST-backed coverage, WCAG 2.2 AA + APCA contrast, hardcoded-literal lints, and token architecture audits (`--strict-fallbacks`, `--sys-no-literal`, `--no-primitive-in-components`). |
| `themeply inspect` / `explain` / `graph` / `diff` | Query compiled IR, explain token resolution chains, export reference graphs, or compute semantic breaking diffs (`json` / `github` / `pretty`). |
| `themeply mcp` | Starts a JSON-RPC 2.0 stdio Model Context Protocol server exposing tools (`themeply_inspect`, `themeply_explain`, `themeply_check`, `themeply_lookup`, `themeply_diff`) and resources (`themeply://tokens`). |
| `runInit` / `runBuild` / `runCheck` / `runSchema` / `runMcp` (`.` JS entry) | Programmatic API behind CLI subcommands — for embedding/testing outside the CLI binary. |

## Example

```sh
npm i -D @themeply/cli
themeply init                 # writes theme/theme.config.ts
themeply build                # theme/theme.config.ts → tokens.css
themeply check                # AST token coverage / APCA contrast / hardcode / architecture lint
themeply mcp --config theme/theme.config.ts
```

Exit code is `1` only when at least one `error`-level `check` finding was reported — warnings
never affect the exit code.

Full API & options → [`packages/cli/README.md` on GitHub](https://github.com/axiomasoft/themeply/tree/main/packages/cli#readme).
