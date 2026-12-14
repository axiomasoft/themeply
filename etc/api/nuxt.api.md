# @themeply/nuxt

> Packed `.d.ts` snapshot for public export map entries. Update with `pnpm api-report:update`.

## Export `.`

<!-- types: ./dist/types.d.mts -->

### File `dist/types.d.mts`

```dts
export { default } from './module.mjs'

export { type ModuleOptions } from './module.mjs'
```

### File `dist/module.d.mts`

```dts
import * as _nuxt_schema from '@nuxt/schema';
import { ResolveOptions, SerializeCssOptions, CompilerExtension } from '@themeply/core/compiler';

/**
 * Public module options for `@themeply/nuxt` (`configKey: 'themeply'`).
 */
interface ModuleOptions {
    /** Inject `@themeply/css` foundation stylesheets (`tokens.css` + `index.css`). Default `true`. */
    css?: boolean | undefined;
    /** `localStorage` persistence key shared between anti-FOUC script and `@themeply/vue`. Default `'themeply-theme'`. */
    storageKey?: string | undefined;
    /** Fallback preference when nothing is persisted (`'system'` or explicit theme name). */
    default?: string | undefined;
    /** Closed list of allowed theme names; derived automatically when `theme` is configured. */
    themes?: readonly string[] | undefined;
    /** Appearance schemes map (`theme -> 'light' | 'dark'`); derived automatically when `theme` is configured. */
    schemes?: Readonly<Record<string, 'light' | 'dark'>> | undefined;
    /** DOM attribute toggled on `<html>`. Default `'data-theme'`. */
    attribute?: string | undefined;
    /** Inject anti-FOUC inline `<script>` into `<head>`. Default `true`. */
    fouc?: boolean | undefined;
    /** Path to user theme module (`export default defineTheme(...)`). */
    theme?: string | undefined;
    /** Watch directory for granular CSS-HMR in dev mode. Defaults to `dirname(theme)`. */
    tokensDir?: string | undefined;
    /** Resolver options forwarded to `compileTheme`. */
    resolve?: ResolveOptions | undefined;
    /** CSS serializer options forwarded to `compileTheme`. */
    serialize?: SerializeCssOptions | undefined;
    /** Compiler extensions forwarded to `compileTheme`. */
    extensions?: readonly CompilerExtension[] | undefined;
}

declare const _default: _nuxt_schema.NuxtModule<ModuleOptions, ModuleOptions, false>;

export { _default as default };
export type { ModuleOptions };
```
