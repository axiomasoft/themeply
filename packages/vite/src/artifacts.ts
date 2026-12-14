import {
  DEFAULT_ATTRIBUTE,
  DEFAULT_STORAGE_KEY,
  themeInitScript,
  type ThemeInitScriptOptions,
} from '@themeply/core/anti-fouc'
import type { CompileResult } from '@themeply/core/compiler'
import {
  buildCspArtifact,
  buildViteManifest,
  serializeCspArtifact,
  serializeViteManifest,
} from '@themeply/core/delivery'
import { relative, resolve as resolvePath, sep } from 'node:path'
import { atomicWriteText, removeIfOwned } from './fs'
import type { ThemeplyArtifactsOptions, ViteFoucOptions } from './types'

/** `path.relative` uses `\\` on Windows; manifests always carry `/`. */
export function toPosixPath(path: string, separator: string = sep): string {
  return separator === '/' ? path : path.split(separator).join('/')
}

export interface ArtifactPaths {
  readonly dir: string
  readonly manifest: string
  readonly csp: string
  readonly css?: string
}

export function resolveArtifactPaths(
  root: string,
  artifacts: ThemeplyArtifactsOptions,
  cssImportFile?: string,
): ArtifactPaths {
  const dir = resolvePath(root, artifacts.dir ?? '.themeply')
  const manifest = resolvePath(dir, artifacts.manifestFile ?? 'manifest.json')
  const csp = resolvePath(dir, artifacts.cspFile ?? 'csp.json')
  return {
    dir,
    manifest,
    csp,
    ...(cssImportFile !== undefined ? { css: cssImportFile } : {}),
  }
}

export interface WriteArtifactsInput {
  readonly root: string
  readonly paths: ArtifactPaths
  readonly compiled: CompileResult
  readonly virtualModuleId: string
  readonly fouc?: boolean | ViteFoucOptions | undefined
  readonly csp?: boolean | ThemeInitScriptOptions | undefined
}

function resolveFoucCspOptions(
  csp: boolean | ThemeInitScriptOptions | undefined,
  fouc: boolean | ViteFoucOptions | undefined,
): ThemeInitScriptOptions | undefined {
  if (csp === false) return undefined
  if (typeof csp === 'object') return csp
  if (csp === true) {
    return typeof fouc === 'object' ? fouc : {}
  }
  if (fouc !== undefined && fouc !== false) {
    return fouc === true ? {} : fouc
  }
  return undefined
}

/**
 * Writes disk artifacts in crash-safe order:
 * 1. CSS file (already written before manifest)
 * 2. CSP artifact (when `artifacts.csp` or `injectFouc` is enabled)
 * 3. Manifest JSON LAST so readers never observe a manifest referencing unwritten CSS/CSP.
 */
export function writeDeliveryArtifacts(input: WriteArtifactsInput): void {
  const cspOpts = resolveFoucCspOptions(input.csp, input.fouc)
  if (cspOpts !== undefined) {
    const script = themeInitScript(cspOpts)
    const storageKey = cspOpts.storageKey === undefined ? DEFAULT_STORAGE_KEY : cspOpts.storageKey
    const artifact = buildCspArtifact({
      script,
      storageKey,
      attribute: cspOpts.attribute ?? DEFAULT_ATTRIBUTE,
    })
    atomicWriteText(input.paths.csp, serializeCspArtifact(artifact))
  } else {
    removeIfOwned(input.paths.csp)
  }

  const common = {
    fingerprint: input.compiled.fingerprint,
    css: input.compiled.css,
    resolved: input.compiled.resolved,
    document: input.compiled.document,
  }
  const manifest = buildViteManifest(
    input.paths.css !== undefined
      ? { ...common, delivery: 'file', cssRelativePath: toPosixPath(relative(input.root, input.paths.css)) }
      : { ...common, delivery: 'virtual', virtualModuleId: input.virtualModuleId },
  )
  atomicWriteText(input.paths.manifest, serializeViteManifest(manifest))
}
