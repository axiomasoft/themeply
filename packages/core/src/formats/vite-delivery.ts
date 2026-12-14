import { createHash } from 'node:crypto'
import { ThemeplyError } from '../errors'
import { compareCodeUnit } from '../internal/collections'
import type { IrDocument, IrToken } from '../model/ir'
import { COMPILER_VERSION } from '../pipeline/types'
import type { CssVarName, ResolvedTheme } from '../types'

/** Machine contract version for PHP-readable Vite delivery manifests. */
export const THEMEPLY_VITE_MANIFEST_SCHEMA_VERSION = 1 as const

/** Ownership marker written into every Themeply Vite artifact directory. */
export const THEMEPLY_VITE_ARTIFACT_OWNER = '@themeply/vite'

export const THEMEPLY_CSP_ARTIFACT_SCHEMA_VERSION = 1 as const

/** Fields shared by every CSS delivery mode of the manifest. */
export interface ThemeplyViteManifestCssBaseV1 {
  readonly sha256: string
  readonly bytes: number
  /** Subresource-integrity form (`sha256-<base64>`). */
  readonly integrity: string
}

/** CSS served by the Vite virtual module (`import 'virtual:themeply.css'`). */
export interface ThemeplyViteManifestVirtualCssV1 extends ThemeplyViteManifestCssBaseV1 {
  readonly delivery: 'virtual'
  /** Public virtual module id. */
  readonly virtualModuleId: string
}

/** CSS written to disk (`cssImport`), e.g. for server templates or a `<link>`. */
export interface ThemeplyViteManifestFileCssV1 extends ThemeplyViteManifestCssBaseV1 {
  readonly delivery: 'file'
  /** Project-root-relative POSIX path. */
  readonly relativePath: string
}

export type ThemeplyViteManifestCssV1 = ThemeplyViteManifestVirtualCssV1 | ThemeplyViteManifestFileCssV1

export interface ThemeplyViteManifestDeprecatedVarV1 {
  readonly name: CssVarName
  /** DTCG `$deprecated` string when provided; omitted when boolean `true`. */
  readonly message?: string
}

export interface ThemeplyViteManifestV1 {
  readonly schemaVersion: typeof THEMEPLY_VITE_MANIFEST_SCHEMA_VERSION
  readonly owner: string
  readonly compilerVersion: string
  readonly fingerprint: string
  readonly css: ThemeplyViteManifestCssV1
  readonly themes: readonly string[]
  readonly cssVariables: readonly string[]
  /** Present when compile IR carries `$deprecated` metadata for emitted variables. */
  readonly deprecatedCssVariables?: readonly ThemeplyViteManifestDeprecatedVarV1[]
}

export interface ThemeplyCspArtifactV1 {
  readonly schemaVersion: typeof THEMEPLY_CSP_ARTIFACT_SCHEMA_VERSION
  readonly owner: string
  readonly storageKey: string | null
  readonly attribute: string
  readonly script: {
    readonly content: string
    readonly bytes: number
    readonly sha256: string
    /** Base64 digest for CSP `script-src 'sha256-…'` (exact emitted script bytes). */
    readonly cspSha256: string
    /** Ready-to-use CSP source expression (`'sha256-…'`). */
    readonly directive: `'sha256-${string}'`
  }
}

export function sha256Hex(bytes: string): string {
  return createHash('sha256').update(bytes).digest('hex')
}

export function sha256Integrity(bytes: string): string {
  return `sha256-${createHash('sha256').update(bytes).digest('base64')}`
}

export function cspSha256Base64(script: string): string {
  return createHash('sha256').update(script).digest('base64')
}

export function sortedThemeNames(resolved: ResolvedTheme): readonly string[] {
  return Object.keys(resolved.themes).sort(compareCodeUnit)
}

export function sortedCssVariables(resolved: ResolvedTheme): readonly string[] {
  return Object.keys(resolved.vars).sort(compareCodeUnit)
}

function pathKey(path: readonly string[]): string {
  return JSON.stringify(path)
}

function varNamesForPath(resolved: ResolvedTheme, path: readonly string[]): readonly CssVarName[] {
  const key = pathKey(path)
  const names: CssVarName[] = []
  for (const token of resolved.tokens) {
    if (pathKey(token.path) === key) names.push(token.varName)
  }
  for (const themeTokens of Object.values(resolved.themes)) {
    for (const token of themeTokens) {
      if (pathKey(token.path) === key) names.push(token.varName)
    }
  }
  return names
}

/** Collects deprecated CSS variables from canonical IR + resolved var names (skips `$deprecated: false`). */
export function deprecatedCssVariablesFromIr(
  document: IrDocument,
  resolved: ResolvedTheme,
): readonly ThemeplyViteManifestDeprecatedVarV1[] {
  const out: ThemeplyViteManifestDeprecatedVarV1[] = []
  const seen = new Set<string>()

  function visit(token: IrToken): void {
    const flag = token.metadata.deprecated
    if (flag === undefined || flag === false) return
    const message = typeof flag === 'string' ? flag : undefined
    for (const name of varNamesForPath(resolved, token.path)) {
      if (seen.has(name)) continue
      seen.add(name)
      out.push(
        Object.freeze({
          name,
          ...(message !== undefined ? { message } : {}),
        }),
      )
    }
  }

  for (const token of document.tokens) visit(token)
  for (const themeTokens of Object.values(document.themes)) {
    for (const token of themeTokens) visit(token)
  }

  return Object.freeze(out.sort((a, b) => compareCodeUnit(a.name, b.name)))
}

interface BuildViteManifestCommonInput {
  readonly owner?: string
  readonly compilerVersion?: string
  readonly fingerprint: string
  readonly css: string
  readonly resolved: ResolvedTheme
  readonly document?: IrDocument
}

export type BuildViteManifestInput = BuildViteManifestCommonInput &
  (
    | { readonly delivery: 'virtual'; readonly virtualModuleId?: string }
    | { readonly delivery: 'file'; readonly cssRelativePath: string }
  )

/** Deterministic manifest object (stable field order for JSON.stringify). */
export function buildViteManifest(input: BuildViteManifestInput): ThemeplyViteManifestV1 {
  const css = input.css
  const integrityFields = {
    sha256: sha256Hex(css),
    bytes: Buffer.byteLength(css, 'utf8'),
    integrity: sha256Integrity(css),
  }
  let cssBlock: ThemeplyViteManifestCssV1
  if (input.delivery === 'virtual') {
    cssBlock = Object.freeze({
      delivery: 'virtual',
      virtualModuleId: input.virtualModuleId ?? 'virtual:themeply.css',
      ...integrityFields,
    })
  } else {
    if (typeof input.cssRelativePath !== 'string' || input.cssRelativePath === '') {
      throw new ThemeplyError('BAD_VALUE', "buildViteManifest: delivery 'file' requires a non-empty cssRelativePath")
    }
    cssBlock = Object.freeze({
      delivery: 'file',
      relativePath: input.cssRelativePath,
      ...integrityFields,
    })
  }

  const deprecated =
    input.document !== undefined
      ? deprecatedCssVariablesFromIr(input.document, input.resolved)
      : undefined

  return Object.freeze({
    schemaVersion: THEMEPLY_VITE_MANIFEST_SCHEMA_VERSION,
    owner: input.owner ?? THEMEPLY_VITE_ARTIFACT_OWNER,
    compilerVersion: input.compilerVersion ?? COMPILER_VERSION,
    fingerprint: input.fingerprint,
    css: cssBlock,
    themes: sortedThemeNames(input.resolved),
    cssVariables: sortedCssVariables(input.resolved),
    ...(deprecated !== undefined && deprecated.length > 0 ? { deprecatedCssVariables: deprecated } : {}),
  })
}

export function serializeViteManifest(manifest: ThemeplyViteManifestV1): string {
  return `${JSON.stringify(manifest, null, 2)}\n`
}

export interface BuildCspArtifactInput {
  readonly owner?: string
  readonly script: string
  readonly storageKey: string | null
  readonly attribute: string
}

export function buildCspArtifact(input: BuildCspArtifactInput): ThemeplyCspArtifactV1 {
  const script = input.script
  const cspSha256 = cspSha256Base64(script)
  return Object.freeze({
    schemaVersion: THEMEPLY_CSP_ARTIFACT_SCHEMA_VERSION,
    owner: input.owner ?? THEMEPLY_VITE_ARTIFACT_OWNER,
    storageKey: input.storageKey,
    attribute: input.attribute,
    script: Object.freeze({
      content: script,
      bytes: Buffer.byteLength(script, 'utf8'),
      sha256: sha256Hex(script),
      cspSha256,
      directive: `'sha256-${cspSha256}'`,
    }),
  })
}

export function serializeCspArtifact(artifact: ThemeplyCspArtifactV1): string {
  return `${JSON.stringify(artifact, null, 2)}\n`
}
