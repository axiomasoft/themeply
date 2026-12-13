import { createHash } from 'node:crypto'
import { ThemeonError } from '../errors'
import { compareCodeUnit } from '../internal/collections'
import type { IrDocument, IrToken } from '../model/ir'
import { COMPILER_VERSION } from '../pipeline/types'
import type { CssVarName, ResolvedTheme } from '../types'

/** Machine contract version for PHP-readable Vite delivery manifests. */
export const THEMEON_VITE_MANIFEST_SCHEMA_VERSION = 1 as const

/** Ownership marker written into every ThemeOn Vite artifact directory. */
export const THEMEON_VITE_ARTIFACT_OWNER = '@themeon/vite'

export const THEMEON_CSP_ARTIFACT_SCHEMA_VERSION = 1 as const

/** Fields shared by every CSS delivery mode of the manifest. */
export interface ThemeonViteManifestCssBaseV1 {
  readonly sha256: string
  readonly bytes: number
  /** Subresource-integrity form (`sha256-<base64>`). */
  readonly integrity: string
}

/** CSS served by the Vite virtual module (`import 'virtual:themeon.css'`). */
export interface ThemeonViteManifestVirtualCssV1 extends ThemeonViteManifestCssBaseV1 {
  readonly delivery: 'virtual'
  /** Public virtual module id. */
  readonly virtualModuleId: string
}

/** CSS written to disk (`cssImport`), e.g. for server templates or a `<link>`. */
export interface ThemeonViteManifestFileCssV1 extends ThemeonViteManifestCssBaseV1 {
  readonly delivery: 'file'
  /** Project-root-relative POSIX path. */
  readonly relativePath: string
}

export type ThemeonViteManifestCssV1 = ThemeonViteManifestVirtualCssV1 | ThemeonViteManifestFileCssV1

export interface ThemeonViteManifestDeprecatedVarV1 {
  readonly name: CssVarName
  /** DTCG `$deprecated` string when provided; omitted when boolean `true`. */
  readonly message?: string
}

export interface ThemeonViteManifestV1 {
  readonly schemaVersion: typeof THEMEON_VITE_MANIFEST_SCHEMA_VERSION
  readonly owner: string
  readonly compilerVersion: string
  readonly fingerprint: string
  readonly css: ThemeonViteManifestCssV1
  readonly themes: readonly string[]
  readonly cssVariables: readonly string[]
  /** Present when compile IR carries `$deprecated` metadata for emitted variables. */
  readonly deprecatedCssVariables?: readonly ThemeonViteManifestDeprecatedVarV1[]
}

export interface ThemeonCspArtifactV1 {
  readonly schemaVersion: typeof THEMEON_CSP_ARTIFACT_SCHEMA_VERSION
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
): readonly ThemeonViteManifestDeprecatedVarV1[] {
  const out: ThemeonViteManifestDeprecatedVarV1[] = []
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
export function buildViteManifest(input: BuildViteManifestInput): ThemeonViteManifestV1 {
  const css = input.css
  const integrityFields = {
    sha256: sha256Hex(css),
    bytes: Buffer.byteLength(css, 'utf8'),
    integrity: sha256Integrity(css),
  }
  let cssBlock: ThemeonViteManifestCssV1
  if (input.delivery === 'virtual') {
    cssBlock = Object.freeze({
      delivery: 'virtual',
      virtualModuleId: input.virtualModuleId ?? 'virtual:themeon.css',
      ...integrityFields,
    })
  } else {
    if (typeof input.cssRelativePath !== 'string' || input.cssRelativePath === '') {
      throw new ThemeonError('BAD_VALUE', "buildViteManifest: delivery 'file' requires a non-empty cssRelativePath")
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
    schemaVersion: THEMEON_VITE_MANIFEST_SCHEMA_VERSION,
    owner: input.owner ?? THEMEON_VITE_ARTIFACT_OWNER,
    compilerVersion: input.compilerVersion ?? COMPILER_VERSION,
    fingerprint: input.fingerprint,
    css: cssBlock,
    themes: sortedThemeNames(input.resolved),
    cssVariables: sortedCssVariables(input.resolved),
    ...(deprecated !== undefined && deprecated.length > 0 ? { deprecatedCssVariables: deprecated } : {}),
  })
}

export function serializeViteManifest(manifest: ThemeonViteManifestV1): string {
  return `${JSON.stringify(manifest, null, 2)}\n`
}

export interface BuildCspArtifactInput {
  readonly owner?: string
  readonly script: string
  readonly storageKey: string | null
  readonly attribute: string
}

export function buildCspArtifact(input: BuildCspArtifactInput): ThemeonCspArtifactV1 {
  const script = input.script
  const cspSha256 = cspSha256Base64(script)
  return Object.freeze({
    schemaVersion: THEMEON_CSP_ARTIFACT_SCHEMA_VERSION,
    owner: input.owner ?? THEMEON_VITE_ARTIFACT_OWNER,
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

export function serializeCspArtifact(artifact: ThemeonCspArtifactV1): string {
  return `${JSON.stringify(artifact, null, 2)}\n`
}
