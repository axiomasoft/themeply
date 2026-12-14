import { defineConfig } from 'tsdown'

export default defineConfig({
  entry: ['src/contract.ts', 'src/theme/default.ts'],
  format: ['es'],
  dts: true,
  clean: true,
  treeshake: true,
  outExtensions: () => ({ js: '.js' }),
  // `@themeply/core`/`@themeply/colors` — devDeps (workspace:*, P2.7), НЕ должны бандлиться в
  // dist/theme/default.js: бандлинг создаёт вторую копию core с собственным TOKEN_BRAND-
  // символом (module-instance hazard) — `isToken()` в реальном `@themeply/core`, вызванном из
  // gen-tokens.mjs, тогда не узнаёт Token-объекты из забандленной копии, и резолвер трактует
  // их как обычные подгруппы {type,path,value} вместо ссылок.
  deps: { neverBundle: [
    '@themeply/core',
    '@themeply/core/authoring',
    '@themeply/core/compiler',
    '@themeply/core/runtime',
    '@themeply/core/dtcg',
    '@themeply/core/tenant',
    '@themeply/colors',
  ] },
})
