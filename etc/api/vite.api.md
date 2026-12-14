# @themeply/vite

> Packed `.d.ts` snapshot for public export map entries. Update with `pnpm api-report:update`.

## Export `.`

<!-- types: ./dist/index.d.ts -->

### File `dist/index.d.ts`

```dts
import { ThemeInitScriptOptions } from "@themeply/core/anti-fouc";
import { CompilerExtension, ResolveOptions, SerializeCssOptions } from "@themeply/core/compiler";
import { Plugin } from "vite";
import { ThemeDefinition } from "@themeply/core/authoring";

//#region src/types.d.ts
/** Disk artifacts for server/CSP consumers (manifest, CSS file, CSP hashes). */
interface ThemeplyArtifactsOptions {
  /** Output directory relative to Vite root. Default `.themeply`. */
  dir?: string | undefined;
  /** Manifest filename inside `dir`. Default `manifest.json`. */
  manifestFile?: string | undefined;
  /** CSP artifact filename inside `dir`. Default `csp.json`. */
  cspFile?: string | undefined;
  /** Trailing debounce for watch/HMR artifact writes. Default `50` ms. */
  debounceMs?: number | undefined;
  /**
   * Emit `csp.json` even when HTML `<script>` injection (`injectFouc`) is disabled,
   * e.g. for server-rendered layouts that embed `script.content` and CSP hashes directly.
   */
  csp?: boolean | ThemeInitScriptOptions | undefined;
}
interface ViteFoucOptions extends ThemeInitScriptOptions {
  /** Optional CSP `nonce` attribute added to the injected anti-FOUC `<script>` tag. */
  readonly nonce?: string | undefined;
}
interface ThemeplyViteOptions {
  /**
   * Theme definition or (async) factory invoked on initial load and HMR updates.
   */
  theme: ThemeDefinition | (() => ThemeDefinition | Promise<ThemeDefinition>);
  /**
   * Files whose updates trigger HMR invalidation for the virtual theme module.
   */
  tokensFiles?: string[] | undefined;
  /** Resolver options forwarded to `compileTheme`. */
  resolve?: ResolveOptions | undefined;
  /** CSS serializer options forwarded to `compileTheme`. */
  serialize?: SerializeCssOptions | undefined;
  /** Optional cache key forwarded to `compileTheme` when custom alias rules are passed. */
  aliasesCacheKey?: string | undefined;
  /** Compiler extensions forwarded to `compileTheme`. */
  extensions?: readonly CompilerExtension[] | undefined;
  /** Virtual module ID. Default `'virtual:themeply.css'`. */
  virtualId?: string | undefined;
  /**
   * Writes CSS to disk and aliases `virtualId` to it for CSS `@import` compatibility.
   * `true` writes to `<root>/.themeply/theme.css`; object customizes the relative path.
   */
  cssImport?: boolean | {
    file?: string;
  } | undefined;
  /**
   * Inject anti-FOUC inline `<script>` into HTML via `transformIndexHtml`.
   * `true` uses default script options; an object customizes options and optional `nonce`.
   */
  injectFouc?: boolean | ViteFoucOptions | undefined;
  /**
   * Emit machine-readable `manifest.json` (and optional `csp.json`) under `.themeply/`.
   * Defaults to `true` when `cssImport` is enabled; otherwise `false`.
   */
  artifacts?: boolean | ThemeplyArtifactsOptions | undefined;
}
//#endregion
//#region src/index.d.ts
/** Creates the Themeply Vite plugin with single-flight HMR, virtual CSS module, and CSP artifacts. */
declare function themeply(options: ThemeplyViteOptions): Plugin;
//#endregion
export { type ThemeplyArtifactsOptions, type ThemeplyViteOptions, type ViteFoucOptions, themeply };
```

## Export `./client`

<!-- types: ./client.d.ts -->

### File `client.d.ts`

```dts
/**
 * Ambient types for Themeply Vite virtual CSS modules.
 *
 * @example
 * ```ts
 * /// <reference types="@themeply/vite/client" />
 * import themeCss from 'virtual:themeply.css'
 * import inlineCss from 'virtual:themeply.css?inline'
 * ```
 */
declare module 'virtual:themeply.css' {
  const css: string
  export default css
}

declare module 'virtual:themeply.css?inline' {
  const css: string
  export default css
}

declare module 'virtual:themeply.css?raw' {
  const css: string
  export default css
}

declare module 'virtual:themeply.css?url' {
  const url: string
  export default url
}
```
