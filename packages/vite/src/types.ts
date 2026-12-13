import type { ThemeInitScriptOptions } from '@themeon/core/anti-fouc'
import type { ThemeDefinition } from '@themeon/core/authoring'
import type { ResolveOptions, SerializeCssOptions } from '@themeon/core/compiler'

/** Disk artifacts for server/CSP consumers (manifest, CSS file, CSP hashes). */
export interface ThemeonArtifactsOptions {
  /** Output directory relative to Vite root. Default `.themeon`. */
  dir?: string | undefined
  /** Manifest filename inside `dir`. Default `manifest.json`. */
  manifestFile?: string | undefined
  /** CSP artifact filename inside `dir`. Default `csp.json`. */
  cspFile?: string | undefined
  /** Trailing debounce for watch/HMR artifact writes. Default `50` ms. */
  debounceMs?: number | undefined
  /**
   * Emit `csp.json` even when HTML `<script>` injection (`injectFouc`) is disabled,
   * e.g. for server-rendered layouts that embed `script.content` and CSP hashes directly.
   */
  csp?: boolean | ThemeInitScriptOptions | undefined
}

export interface ViteFoucOptions extends ThemeInitScriptOptions {
  /** Optional CSP `nonce` attribute added to the injected anti-FOUC `<script>` tag. */
  readonly nonce?: string | undefined
}

export interface ThemeonViteOptions {
  /**
   * Theme definition or (async) factory invoked on initial load and HMR updates.
   */
  theme: ThemeDefinition | (() => ThemeDefinition | Promise<ThemeDefinition>)
  /**
   * Files whose updates trigger HMR invalidation for the virtual theme module.
   */
  tokensFiles?: string[] | undefined
  /** Resolver options forwarded to `compileTheme`. */
  resolve?: ResolveOptions | undefined
  /** CSS serializer options forwarded to `compileTheme`. */
  serialize?: SerializeCssOptions | undefined
  /** Optional cache key forwarded to `compileTheme` when custom alias rules are passed. */
  aliasesCacheKey?: string | undefined
  /** Virtual module ID. Default `'virtual:themeon.css'`. */
  virtualId?: string | undefined
  /**
   * Writes CSS to disk and aliases `virtualId` to it for CSS `@import` compatibility.
   * `true` writes to `<root>/.themeon/theme.css`; object customizes the relative path.
   */
  cssImport?: boolean | { file?: string } | undefined
  /**
   * Inject anti-FOUC inline `<script>` into HTML via `transformIndexHtml`.
   * `true` uses default script options; an object customizes options and optional `nonce`.
   */
  injectFouc?: boolean | ViteFoucOptions | undefined
  /**
   * Emit machine-readable `manifest.json` (and optional `csp.json`) under `.themeon/`.
   * Defaults to `true` when `cssImport` is enabled; otherwise `false`.
   */
  artifacts?: boolean | ThemeonArtifactsOptions | undefined
}
